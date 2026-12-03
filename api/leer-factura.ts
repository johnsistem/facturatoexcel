import type { VercelRequest, VercelResponse } from '@vercel/node';
import { GoogleGenAI } from '@google/genai';

// Cascada de modelos vigentes de Google Gemini API (ordenados de menor a mayor latencia
// para responder siempre en < 5s dentro del timeout de Vercel Serverless).
const GEMINI_MODELS = [
  'gemini-3.5-flash-lite',
  'gemini-3.1-flash-lite',
  'gemini-4-hydrogen',
] as const;

// Timeout máximo por intento de modelo (9s) para evitar HTTP 504 en Vercel si un modelo se queda colgado
const MODEL_TIMEOUT_MS = 9_000;

// Cooldown en memoria (45s) para no perder tiempo reintentando un modelo que acaba de dar 429/503/timeout
const MODEL_COOLDOWN_MS = 45_000;
const modelCooldownUntil = new Map<string, number>();

function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(`TIMEOUT: ${label} tardó más de ${ms}ms`));
    }, ms);
    promise.then(
      (val) => {
        clearTimeout(timer);
        resolve(val);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      }
    );
  });
}

const MAX_BYTES = 4 * 1024 * 1024; // 4 MB
const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf',
]);

const DEFAULT_DAILY_IP_LIMIT = 5;
const WINDOW_MS = 24 * 60 * 60 * 1000;

interface RateLimitEntry {
  count: number;
  resetAt: number;
}

// Rate limit básico en memoria por IP (protección anti-abuso en instancia serverless)
const ipRateLimitMap = new Map<string, RateLimitEntry>();

const PERFILES_PROMPT: Record<string, string> = {
  AUTO: 'Perfil Automático: detecta país, moneda (ISO 4217), ID fiscal (RUC/NIT/RTN/RFC/Cédula Jurídica) e impuesto (IVA/ISV/ITBMS/IGV) directamente del comprobante.',
  NI: 'Perfil Nicaragua: RUC del proveedor, impuesto IVA 15%, moneda habitual NIO (Córdobas, C$) o USD ($).',
  HN: 'Perfil Honduras: RTN del proveedor, impuesto ISV 15%, moneda habitual HNL (Lempiras, L) o USD.',
  CR: 'Perfil Costa Rica: Cédula Jurídica del proveedor, impuesto IVA 13%, moneda habitual CRC (Colones, ₡) o USD.',
  GT: 'Perfil Guatemala: NIT del proveedor, impuesto IVA 12%, moneda habitual GTQ (Quetzales, Q) o USD.',
  SV: 'Perfil El Salvador: NIT del proveedor, impuesto IVA 13%, moneda habitual USD ($).',
  MX: 'Perfil México: RFC del proveedor, impuesto IVA 16%, moneda habitual MXN ($) o USD.',
  PA: 'Perfil Panamá: RUC del proveedor, impuesto ITBMS 7%, moneda habitual USD (B/. o $).',
  OTRO: 'Perfil Otro país de Latinoamérica: detecta ID fiscal, moneda ISO e impuesto directamente de la factura.',
};

const FACTURA_JSON_SCHEMA = {
  type: 'object',
  properties: {
    fecha: {
      type: ['string', 'null'],
      description: 'Fecha de emisión en formato YYYY-MM-DD, o null si no es legible.',
    },
    numero_factura: {
      type: 'string',
      description: 'Número o folio de la factura tal como aparece en el documento.',
    },
    id_fiscal_proveedor: {
      type: 'string',
      description: 'RUC, NIT, RTN, RFC, Cédula Jurídica o ID fiscal del proveedor, limpio sin etiquetas.',
    },
    proveedor: {
      type: 'string',
      description: 'Nombre comercial o razón social del proveedor emisor.',
    },
    moneda: {
      type: 'string',
      description: 'Código ISO 4217 de 3 letras (ej. NIO, USD, HNL, CRC, GTQ, MXN, COP, EUR).',
    },
    subtotal_gravado: {
      type: 'number',
      description: 'Subtotal sujeto a impuesto (sin incluir el impuesto). 0 si toda la factura es exenta.',
    },
    subtotal_exento: {
      type: 'number',
      description: 'Subtotal exento o no gravado. 0 si no aplica.',
    },
    impuesto: {
      type: 'number',
      description: 'Monto total del impuesto (IVA, ISV, ITBMS, IGV). 0 si es exento.',
    },
    tasa_impuesto_detectada: {
      type: ['number', 'null'],
      description: 'Porcentaje de impuesto detectado en la factura (ej. 15, 13, 12, 16, 7), o null si no aplica.',
    },
    total: {
      type: 'number',
      description: 'Monto total final a pagar de la factura.',
    },
    confianza: {
      type: 'string',
      enum: ['alta', 'media', 'baja'],
      description: 'Nivel de confianza de la extracción según nitidez y completitud del documento.',
    },
    observacion: {
      type: 'string',
      description: 'Nota breve en español si algún dato estaba borroso, arrugado, cortado o ambiguo; vacío si todo es claro.',
    },
  },
  required: [
    'fecha',
    'numero_factura',
    'id_fiscal_proveedor',
    'proveedor',
    'moneda',
    'subtotal_gravado',
    'subtotal_exento',
    'impuesto',
    'tasa_impuesto_detectada',
    'total',
    'confianza',
    'observacion',
  ],
  additionalProperties: false,
};

function getClientIp(req: VercelRequest): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.length > 0) {
    return forwarded.split(',')[0].trim();
  }
  if (Array.isArray(forwarded) && forwarded.length > 0) {
    return forwarded[0].trim();
  }
  return req.socket?.remoteAddress || 'unknown';
}

function checkRateLimit(ip: string): { allowed: boolean; remaining: number } {
  const limit = Number(process.env.DAILY_IP_LIMIT) || DEFAULT_DAILY_IP_LIMIT;
  const now = Date.now();
  const entry = ipRateLimitMap.get(ip);

  if (!entry || now > entry.resetAt) {
    ipRateLimitMap.set(ip, { count: 1, resetAt: now + WINDOW_MS });
    return { allowed: true, remaining: Math.max(0, limit - 1) };
  }

  if (entry.count >= limit) {
    return { allowed: false, remaining: 0 };
  }

  entry.count += 1;
  return { allowed: true, remaining: Math.max(0, limit - entry.count) };
}

function refundRateLimit(ip: string): void {
  const entry = ipRateLimitMap.get(ip);
  if (entry && entry.count > 0) {
    entry.count -= 1;
  }
}

function estimateBase64Bytes(base64: string): number {
  const clean = base64.replace(/\s+/g, '');
  const padding = clean.endsWith('==') ? 2 : clean.endsWith('=') ? 1 : 0;
  return Math.floor((clean.length * 3) / 4) - padding;
}

function toSafeNumber(val: unknown): number {
  const n = typeof val === 'number' ? val : Number(val);
  return Number.isFinite(n) ? Math.round((n + Number.EPSILON) * 100) / 100 : 0;
}

function normalizeCurrency(raw: unknown, perfilCodigo = 'AUTO'): string {
  const val = String(raw ?? '').trim().toUpperCase();
  if (!val) return perfilCodigo === 'MX' ? 'MXN' : 'USD';
  if (val === 'C$' || val === 'CORDOBAS' || val === 'CÓRDOBAS') return 'NIO';
  if (val === '₡' || val === 'COLONES') return 'CRC';
  if (val === 'Q' || val === 'QUETZALES') return 'GTQ';
  if (val === 'L' || val === 'L.' || val === 'LEMPIRAS') return 'HNL';
  if (val === 'MX$' || val === 'PESOS' || (val === '$' && perfilCodigo === 'MX')) return 'MXN';
  if (val === 'B/.' || val === 'US$' || val === '$') return 'USD';
  return val.slice(0, 5);
}

function normalizeExtraction(raw: Record<string, unknown>, perfilCodigo = 'AUTO') {
  const confianzaRaw = String(raw.confianza ?? 'media').toLowerCase();
  const confianza =
    confianzaRaw === 'alta' || confianzaRaw === 'media' || confianzaRaw === 'baja'
      ? confianzaRaw
      : 'media';

  const tasaRaw = raw.tasa_impuesto_detectada;
  const tasa =
    tasaRaw === null || tasaRaw === undefined || tasaRaw === ''
      ? null
      : Number.isFinite(Number(tasaRaw))
      ? Number(tasaRaw)
      : null;

  return {
    fecha: typeof raw.fecha === 'string' && raw.fecha.trim() ? raw.fecha.trim() : null,
    numero_factura: String(raw.numero_factura ?? '').trim(),
    id_fiscal_proveedor: String(raw.id_fiscal_proveedor ?? '').trim(),
    proveedor: String(raw.proveedor ?? '').trim(),
    moneda: normalizeCurrency(raw.moneda, perfilCodigo),
    subtotal_gravado: toSafeNumber(raw.subtotal_gravado),
    subtotal_exento: toSafeNumber(raw.subtotal_exento),
    impuesto: toSafeNumber(raw.impuesto),
    tasa_impuesto_detectada: tasa,
    total: toSafeNumber(raw.total),
    confianza,
    observacion: String(raw.observacion ?? '').trim(),
  };
}

function isValidClientPin(pin: unknown): boolean {
  if (typeof pin !== 'string') return false;
  const cleanPin = pin.trim();
  if (!cleanPin) return false;

  const rawPins = process.env.CLIENT_PINS || '';
  if (!rawPins.trim()) return false;

  const validPins = rawPins
    .split(',')
    .map((p) => p.trim())
    .filter(Boolean);

  return validPins.includes(cleanPin);
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Método no permitido. Usa POST.' });
  }

  const body = (req.body ?? {}) as {
    action?: unknown;
    accessPin?: unknown;
    fileBase64?: unknown;
    mimeType?: unknown;
    perfilFiscal?: unknown;
  };

  if (body.action === 'verify-pin') {
    const valid = isValidClientPin(body.accessPin);
    return res.status(valid ? 200 : 401).json({
      valid,
      error: valid ? undefined : 'Código de despacho inválido o inactivo.',
    });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({
      error:
        'Falta configurar GEMINI_API_KEY en el servidor. Revisa tu archivo .env o las variables de entorno en Vercel.',
    });
  }

  const hasPin = typeof body.accessPin === 'string' && body.accessPin.trim().length > 0;
  const hasValidPin = hasPin && isValidClientPin(body.accessPin);

  if (hasPin && !hasValidPin) {
    return res.status(401).json({
      code: 'INVALID_PIN',
      error: 'El código de despacho ingresado no es válido o fue desactivado.',
    });
  }

  const ip = getClientIp(req);
  if (!hasValidPin) {
    const rate = checkRateLimit(ip);
    res.setHeader('X-RateLimit-Remaining', String(rate.remaining));
    if (!rate.allowed) {
      return res.status(429).json({
        code: 'DAILY_LIMIT',
        error:
          'Has alcanzado el límite diario gratuito de 5 facturas desde esta conexión. Intenta nuevamente mañana.',
      });
    }
  } else {
    res.setHeader('X-RateLimit-Remaining', 'unlimited');
  }

  if (!body || typeof body.fileBase64 !== 'string' || typeof body.mimeType !== 'string') {
    return res.status(400).json({
      error: 'Solicitud incompleta: se requieren fileBase64 y mimeType.',
    });
  }

  const mimeType = body.mimeType.trim().toLowerCase();
  if (!ALLOWED_MIME_TYPES.has(mimeType)) {
    return res.status(400).json({
      error: `Tipo de archivo no permitido (${mimeType}). Usa JPG, PNG, WebP o PDF.`,
    });
  }

  const cleanBase64 = body.fileBase64.replace(/^data:[^;]+;base64,/, '').trim();
  if (!cleanBase64) {
    return res.status(400).json({ error: 'El archivo recibido está vacío.' });
  }

  if (estimateBase64Bytes(cleanBase64) > MAX_BYTES) {
    return res.status(413).json({
      error: 'El archivo excede el límite máximo de 4 MB.',
    });
  }

  const perfilCodigo =
    typeof body.perfilFiscal === 'string' && body.perfilFiscal in PERFILES_PROMPT
      ? body.perfilFiscal
      : 'AUTO';

  const instruccionSistema = [
    'Eres un asistente experto en digitación contable de facturas de compras en Latinoamérica.',
    'Extrae con máxima precisión los datos visibles en la factura adjunta (foto o PDF).',
    'Reglas estrictas:',
    '- NO inventes números ni fechas. Si un campo no es legible, usa null (para fecha/tasa) o "" (para texto) y marca confianza="baja" con una observación breve.',
    '- Convierte la fecha al formato ISO YYYY-MM-DD (recuerda que en LatAm suele aparecer como DD/MM/YYYY).',
    '- Usa punto decimal para los números (ej. 1250.50), sin símbolos de moneda ni comas de miles.',
    '- Si la factura solo muestra Total e Impuesto, deduce subtotal_gravado = total - impuesto - subtotal_exento solo si es evidente; si es exenta, coloca subtotal_gravado=0, impuesto=0 y el monto en subtotal_exento.',
    '- Extrae el ID fiscal del proveedor (emisor), NO el del cliente/comprador.',
    PERFILES_PROMPT[perfilCodigo],
  ].join('\n');

  try {
    const ai = new GoogleGenAI({ apiKey });

    const mediaPart =
      mimeType === 'application/pdf'
        ? {
            type: 'document' as const,
            data: cleanBase64,
            mime_type: 'application/pdf' as const,
          }
        : {
            type: 'image' as const,
            data: cleanBase64,
            mime_type: mimeType as 'image/jpeg' | 'image/png' | 'image/webp',
          };

    // En Interactions API v1 (@google/genai >= 3.x), input recibe pasos tipados (user_input -> content[])
    const crearInteraccion = (model: string) =>
      ai.interactions.create({
        model,
        store: false, // Garantiza Cero Almacenamiento también del lado de la API
        system_instruction: instruccionSistema,
        input: [
          {
            type: 'user_input',
            content: [
              {
                type: 'text',
                text: 'Extrae los datos contables de esta factura de compra siguiendo estrictamente el esquema JSON solicitado.',
              },
              mediaPart,
            ],
          },
        ],
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: FACTURA_JSON_SCHEMA,
        },
      });

    // Ordenar modelos poniendo primero los que no están en cooldown por 429/503 reciente
    const ahora = Date.now();
    const modelosOrdenados = [...GEMINI_MODELS].sort((a, b) => {
      const aEnfriando = (modelCooldownUntil.get(a) ?? 0) > ahora ? 1 : 0;
      const bEnfriando = (modelCooldownUntil.get(b) ?? 0) > ahora ? 1 : 0;
      return aEnfriando - bEnfriando;
    });

    let interaction;
    let ultimoError: unknown = null;

    for (const model of modelosOrdenados) {
      try {
        interaction = await withTimeout(crearInteraccion(model), MODEL_TIMEOUT_MS, model);
        ultimoError = null;
        break;
      } catch (modelErr: unknown) {
        ultimoError = modelErr;
        const msg = modelErr instanceof Error ? modelErr.message : '';
        const esRecuperable =
          msg.includes('TIMEOUT') ||
          msg.includes('503') ||
          msg.includes('high demand') ||
          msg.includes('UNAVAILABLE') ||
          msg.includes('429') ||
          msg.toLowerCase().includes('quota');

        if (esRecuperable) {
          modelCooldownUntil.set(model, Date.now() + MODEL_COOLDOWN_MS);
          console.warn(
            `[api/leer-factura] ${model} lento o saturado (timeout/429/503); probando siguiente modelo.`
          );
          continue;
        }
        throw modelErr;
      }
    }

    if (!interaction) {
      throw ultimoError ?? new Error('Todos los modelos de Gemini están temporalmente ocupados.');
    }

    const outputText = interaction.output_text;
    if (!outputText) {
      if (!hasValidPin) refundRateLimit(ip);
      return res.status(502).json({
        error: 'El modelo no devolvió contenido legible para esta factura. Intenta con una foto más nítida.',
      });
    }

    let parsed: Record<string, unknown>;
    try {
      parsed = JSON.parse(outputText) as Record<string, unknown>;
    } catch {
      if (!hasValidPin) refundRateLimit(ip);
      return res.status(502).json({
        error: 'La respuesta del extractor no tuvo formato JSON válido. Intenta de nuevo.',
      });
    }

    const factura = normalizeExtraction(parsed, perfilCodigo);
    return res.status(200).json({ factura });
  } catch (err: unknown) {
    if (!hasValidPin) refundRateLimit(ip);
    console.error('[api/leer-factura] Error llamando a Gemini:', err);
    const message = err instanceof Error ? err.message : '';
    if (message.includes('API key') || message.includes('401') || message.includes('403')) {
      return res.status(500).json({
        error: 'La clave GEMINI_API_KEY es inválida o no tiene permisos. Verifica tu configuración en Google AI Studio.',
      });
    }
    if (message.includes('429') || message.toLowerCase().includes('quota')) {
      return res.status(429).json({
        code: 'GEMINI_RATE_LIMIT',
        error: 'Se alcanzó temporalmente el límite de solicitudes de la API de Gemini. Espera unos segundos e intenta de nuevo.',
      });
    }
    if (message.includes('503') || message.includes('high demand') || message.includes('UNAVAILABLE')) {
      return res.status(503).json({
        code: 'GEMINI_UNAVAILABLE',
        error: 'El servicio de IA tiene alta demanda en este momento. Espera unos segundos e intenta de nuevo.',
      });
    }
    return res.status(500).json({
      error: 'No pudimos procesar esta factura en este momento. Intenta de nuevo con una imagen más clara.',
    });
  }
}
