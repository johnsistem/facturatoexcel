# Contexto Completo del Proyecto — Facturas a Excel (Multi-País LatAm)

Este documento resume la arquitectura, decisiones técnicas, archivos clave y estado actual del proyecto para cualquier desarrollador, asesor o agente que retome el trabajo.

---

## 1. Propósito del Producto
Aplicación web rápida para contadores y pequeños negocios de Latinoamérica que convierte fotos (`JPG`, `PNG`, `WebP`) y `PDF`s de facturas de compras en un archivo **Excel (`.xlsx`) limpio, validado matemáticamente y listo para contabilidad**.

### Principios No Negociables
1. **Sin almacenamiento propio:** No hay base de datos ni login obligatorio. Las imágenes y PDFs viven únicamente en memoria del navegador (`ObjectURL`) y en memoria efímera durante la petición HTTP (`store: false` en la API de Gemini).
2. **Validación determinista obligatoria (Human-in-the-Loop):** La IA solo extrae campos estructurados; el código puro (`src/lib/validadorFactura.ts`) verifica la matemática y marca cada fila con semáforo 🟢 `OK` o 🟡 `REVISAR` junto a la vista previa del documento original.
3. **Costo \$0 en MVP:** Frontend estático (Vite + React + Tailwind) + 1 Serverless Function en Vercel (`api/leer-factura.ts`).

---

## 2. Arquitectura y Archivos Clave

### Backend (Vercel Serverless)
- `api/leer-factura.ts`
  - Recibe `{ fileBase64, mimeType, perfilFiscal, accessPin? }` por `POST`.
  - Si recibe `{ action: 'verify-pin', accessPin }`, valida el PIN contra `process.env.CLIENT_PINS` sin consumir cuota de Gemini.
  - Valida tamaño máximo (`4 MB`) y tipos (`image/jpeg`, `image/png`, `image/webp`, `application/pdf`).
  - Aplica rate-limit diario por IP en memoria (`DAILY_IP_LIMIT`, por defecto `5`), salvo que se envíe un `accessPin` válido de `CLIENT_PINS`.
  - Llama al SDK oficial **`@google/genai`** (`interactions.create` en API `v1` con formato `user_input` y `store: false`) usando **Structured Outputs (JSON Schema estricto)**.
  - Cascada automática de 3 modelos vigentes con cooldown de 45s para evitar fallos `429`/`503` en lotes:
    1. `gemini-4-hydrogen`
    2. `gemini-3.5-flash-lite`
    3. `gemini-3.1-flash-lite`
  - Normaliza símbolos de moneda comunes (`C$` → `NIO`, `₡` → `CRC`, `Q` → `GTQ`, `L` → `HNL`, `B/.` → `USD`).

### Lógica de Negocio (Frontend Puro)
- `src/lib/perfilesFiscales.ts`: Perfiles `AUTO`, `NI` (15% NIO), `HN` (15% HNL), `CR` (13% CRC), `GT` (12% GTQ), `SV` (13% USD), `MX` (16% MXN), `PA` (7% USD) y `OTRO`.
- `src/lib/validadorFactura.ts`: Validador matemático determinista:
  - Suma: `|(subtotal_gravado + subtotal_exento + impuesto) - total| <= 0.05`.
  - Coherencia de tasa de impuesto según perfil de país (`±1.00`) cuando `subtotal_gravado > 0`.
  - Fecha ISO válida (`YYYY-MM-DD`), `total > 0`, sin montos negativos y control de `confianza === 'baja'`.
- `src/lib/exportarExcel.ts`: Genera `.xlsx` 100% en navegador con `xlsx` (SheetJS):
  - Formato numérico `#,##0.00`.
  - Fórmulas vivas `=SUM(...)` cuando todas las facturas son de una moneda, o `=SUMIF(...)` separadas por moneda (`TOTAL NIO`, `TOTAL USD`, etc.) cuando hay monedas mixtas.
  - Fila final con descargo de responsabilidad contable.
- `src/lib/comprimirImagen.ts`: Compresión ligera en `<canvas>` (máx. 1800px, JPEG 0.82) para fotos pesadas de celular; los PDFs se envían intactos.
- `src/lib/cuotaDiaria.ts`: Control de cuota gratuita diaria (`5/día`) en `localStorage`.
- `src/lib/analytics.ts`: Helper de telemetría sin PII compatible con GA4 (`window.gtag`) y Vercel Analytics (`window.va`). Eventos: `factura_procesada`, `excel_descargado`, `cuota_gratis_alcanzada`, `contacto_clic`, `feedback_usuario`.
- `src/config/contacto.ts`: Número de WhatsApp centralizado (`VITE_WHATSAPP_NUMBER`), mensajes prellenados y texto del descargo de responsabilidad.

### Interfaz (React + Tailwind)
- `src/App.tsx`: Estado principal, orquestación de lotes con pausa (`1.8s`) y reintentos automáticos (`12s` / `20s`) ante `429`/`503`, y soporte de PIN para despachos.
- `src/components/ZonaCarga.tsx`: Drag & Drop, botón de cámara móvil, barra de progreso por factura, botón *Probar con ejemplo* y aviso transparente de privacidad.
- `src/components/TablaFacturas.tsx`: Tabla editable en vivo con recálculo instantáneo del semáforo y descargo de responsabilidad al pie.
- `src/components/VisorDocumento.tsx`: Pantalla partida en desktop / modal en móvil con zoom, rotación y vista de PDF.
- `src/components/BarraResumenExport.tsx`: Totales por moneda, contador `OK` vs `REVISAR` y aviso amable si hay filas amarillas antes de descargar.
- `src/components/TarjetaFeedback.tsx`: Encuesta de 1 clic (`👍 / 😐 / 👎`) post-descarga conectada a `analytics.ts` y WhatsApp.
- `src/components/ContactoDespacho.tsx`: Botón directo a WhatsApp en móvil y WhatsApp Web + QR offline en PC.

---

## 3. Variables de Entorno
Ver `.env.example`:
- `GEMINI_API_KEY`: Clave de Google AI Studio (obligatoria).
- `DAILY_IP_LIMIT`: Límite diario por IP para usuarios gratuitos (opcional, por defecto `5`).
- `CLIENT_PINS`: Lista separada por comas de códigos de acceso para clientes de pago (opcional, ej. `LOPEZ2026,DESPACHO1`).
- `VITE_WHATSAPP_NUMBER`: Número de WhatsApp internacional sin `+` (ej. `50588888888`).

---

## 4. Comandos de Verificación
```bash
npm test      # Pruebas unitarias (Vitest)
npm run build # TypeScript strict + build de producción (Vite)
npm run dev   # Servidor local con middleware para /api/leer-factura
```
