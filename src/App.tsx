import { useEffect, useMemo, useState } from 'react';
import {
  FileSpreadsheet,
  Globe2,
  KeyRound,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import type {
  CodigoPerfilFiscal,
  FacturaExtraida,
  FacturaItem,
  ItemColaCarga,
} from './types/factura';
import {
  LISTA_PERFILES_FISCALES,
  obtenerPerfilFiscal,
} from './lib/perfilesFiscales';
import { validarFactura } from './lib/validadorFactura';
import { prepararArchivoParaApi, validarArchivoEntrada } from './lib/comprimirImagen';
import {
  LIMITE_DIARIO_GRATIS,
  consumirCuota,
  guardarPinDespacho,
  obtenerEstadoCuota,
  obtenerPinDespacho,
} from './lib/cuotaDiaria';
import { descargarExcelFacturas } from './lib/exportarExcel';
import { generarFacturasDemo } from './lib/datosDemo';
import { analytics } from './lib/analytics';
import { ZonaCarga } from './components/ZonaCarga';
import { TablaFacturas } from './components/TablaFacturas';
import { VisorDocumento } from './components/VisorDocumento';
import { BarraResumenExport } from './components/BarraResumenExport';
import { TarjetaFeedback } from './components/TarjetaFeedback';
import { ContactoDespacho } from './components/ContactoDespacho';
import { ModalVideoDemo } from './components/ModalVideoDemo';

export default function App() {
  const [perfilCodigo, setPerfilCodigo] = useState<CodigoPerfilFiscal>('AUTO');
  const [facturas, setFacturas] = useState<FacturaItem[]>([]);
  const [seleccionadaId, setSeleccionadaId] = useState<string | null>(null);
  const [cola, setCola] = useState<ItemColaCarga[]>([]);
  const [procesando, setProcesando] = useState(false);
  const [cuota, setCuota] = useState(() => obtenerEstadoCuota());
  const [accessPin, setAccessPin] = useState(() => obtenerPinDespacho());
  const [mostrarModalPin, setMostrarModalPin] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState<string | null>(null);
  const [verificandoPin, setVerificandoPin] = useState(false);
  const [mensajeGlobal, setMensajeGlobal] = useState<string | null>(null);
  const [mostrarFeedback, setMostrarFeedback] = useState(false);
  const [mostrarVideoDemo, setMostrarVideoDemo] = useState(false);

  const tieneAccesoDespacho = accessPin.trim().length > 0;

  const perfilActual = useMemo(
    () => obtenerPerfilFiscal(perfilCodigo),
    [perfilCodigo]
  );

  // Al cambiar de perfil fiscal, re-validar todas las facturas cargadas al instante
  useEffect(() => {
    setFacturas((prev) =>
      prev.map((item) => ({
        ...item,
        validacion: validarFactura(item.datos, perfilCodigo),
      }))
    );
  }, [perfilCodigo]);

  // Limpiar ObjectURLs al desmontar
  useEffect(() => {
    return () => {
      facturas.forEach((f) => {
        if (f.previewUrl.startsWith('blob:')) {
          URL.revokeObjectURL(f.previewUrl);
        }
      });
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const facturaSeleccionada = useMemo(
    () => facturas.find((f) => f.id === seleccionadaId) ?? null,
    [facturas, seleccionadaId]
  );

  const actualizarItemCola = (id: string, patch: Partial<ItemColaCarga>) => {
    setCola((prev) => prev.map((c) => (c.id === id ? { ...c, ...patch } : c)));
  };

  const procesarArchivos = async (archivos: File[]) => {
    setMensajeGlobal(null);
    const estadoCuota = obtenerEstadoCuota();
    setCuota(estadoCuota);

    if (!tieneAccesoDespacho && estadoCuota.restantes <= 0) {
      analytics.cuotaGratisAlcanzada();
      setMensajeGlobal(
        'Has alcanzado el límite de 5 facturas gratis por hoy. Vuelve mañana o contáctanos por WhatsApp para un plan de despacho.'
      );
      return;
    }

    const permitidosPorCuota = tieneAccesoDespacho
      ? archivos
      : archivos.slice(0, estadoCuota.restantes);
    if (!tieneAccesoDespacho && archivos.length > estadoCuota.restantes) {
      setMensajeGlobal(
        `Solo se procesarán ${estadoCuota.restantes} factura(s) porque es tu cuota disponible restante de hoy.`
      );
    }

    const nuevaCola: ItemColaCarga[] = permitidosPorCuota.map((file, idx) => ({
      id: `upload-${Date.now()}-${idx}`,
      nombreArchivo: file.name,
      estado: 'pendiente',
      progreso: 10,
    }));

    setCola(nuevaCola);
    setProcesando(true);

    for (let i = 0; i < permitidosPorCuota.length; i++) {
      const file = permitidosPorCuota[i];
      const itemCola = nuevaCola[i];

      const errorValidacion = validarArchivoEntrada(file);
      if (errorValidacion) {
        actualizarItemCola(itemCola.id, {
          estado: 'error',
          progreso: 100,
          mensajeError: errorValidacion,
        });
        continue;
      }

      try {
        actualizarItemCola(itemCola.id, { estado: 'comprimiendo', progreso: 35 });
        const preparado = await prepararArchivoParaApi(file);

        // Pausa breve entre facturas consecutivas para evitar ráfagas 429 en el plan gratis de Gemini
        if (i > 0) {
          await new Promise((resolve) => setTimeout(resolve, 1800));
        }

        const MAX_REINTENTOS = 2;
        let payload: {
          factura?: FacturaExtraida;
          error?: string;
          code?: string;
        } = {};
        let respOk = false;
        let ultimoStatus = 500;

        for (let intento = 0; intento <= MAX_REINTENTOS; intento++) {
          actualizarItemCola(itemCola.id, {
            estado: intento === 0 ? 'procesando' : 'reintentando',
            progreso: 65 + intento * 10,
            mensajeEstado:
              intento > 0 ? `Reintentando (${intento}/${MAX_REINTENTOS})...` : undefined,
          });

          const resp = await fetch('/api/leer-factura', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              fileBase64: preparado.base64,
              mimeType: preparado.mimeType,
              perfilFiscal: perfilCodigo,
              ...(tieneAccesoDespacho ? { accessPin } : {}),
            }),
          });

          ultimoStatus = resp.status;
          payload = (await resp.json().catch(() => ({}))) as {
            factura?: FacturaExtraida;
            error?: string;
            code?: string;
          };

          if (resp.ok && payload.factura) {
            respOk = true;
            break;
          }

          const esReintentable =
            (resp.status === 429 && payload.code === 'GEMINI_RATE_LIMIT') ||
            resp.status === 503 ||
            resp.status === 504;

          if (esReintentable && intento < MAX_REINTENTOS) {
            const esperaSeg = intento === 0 ? 12 : 20;
            actualizarItemCola(itemCola.id, {
              estado: 'reintentando',
              progreso: 70,
              mensajeEstado: `Límite API · esperando ${esperaSeg}s...`,
            });
            await new Promise((resolve) => setTimeout(resolve, esperaSeg * 1000));
            continue;
          }

          break;
        }

        if (!respOk || !payload.factura) {
          throw new Error(
            payload.error || `Error del servidor (HTTP ${ultimoStatus}).`
          );
        }

        const previewUrl = URL.createObjectURL(file);
        const validacion = validarFactura(payload.factura, perfilCodigo);
        const nuevaFactura: FacturaItem = {
          id: itemCola.id,
          nombreArchivo: file.name,
          mimeType: file.type,
          previewUrl,
          datos: payload.factura,
          validacion,
        };

        setFacturas((prev) => [...prev, nuevaFactura]);
        setSeleccionadaId((prev) => prev ?? nuevaFactura.id);

        analytics.facturaProcesada(validacion.estado === 'OK' ? 'ok' : 'revisar');

        if (!tieneAccesoDespacho) {
          const cuotaActualizada = consumirCuota(1);
          setCuota(cuotaActualizada);
          if (cuotaActualizada.restantes === 0) {
            analytics.cuotaGratisAlcanzada();
          }
        }

        actualizarItemCola(itemCola.id, { estado: 'completado', progreso: 100 });
      } catch (err: unknown) {
        const msg =
          err instanceof Error
            ? err.message
            : 'No se pudo procesar esta factura.';
        actualizarItemCola(itemCola.id, {
          estado: 'error',
          progreso: 100,
          mensajeError: msg,
        });
      }
    }

    setProcesando(false);
  };

  const handleActualizarCampo = <K extends keyof FacturaExtraida>(
    id: string,
    campo: K,
    valor: FacturaExtraida[K]
  ) => {
    setFacturas((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        const datosActualizados: FacturaExtraida = {
          ...item.datos,
          [campo]: valor,
          // Si el contador editó manualmente la fila, ya la revisó frente al comprobante
          confianza: item.datos.confianza === 'baja' ? 'media' : item.datos.confianza,
        };
        return {
          ...item,
          datos: datosActualizados,
          validacion: validarFactura(datosActualizados, perfilCodigo),
          editadaManualmente: true,
        };
      })
    );
  };

  const handleEliminarFactura = (id: string) => {
    setFacturas((prev) => {
      const target = prev.find((f) => f.id === id);
      if (target && target.previewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(target.previewUrl);
      }
      return prev.filter((f) => f.id !== id);
    });
    if (seleccionadaId === id) {
      setSeleccionadaId(null);
    }
  };

  const handleLimpiarTodo = () => {
    facturas.forEach((f) => {
      if (f.previewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(f.previewUrl);
      }
    });
    setFacturas([]);
    setSeleccionadaId(null);
    setCola([]);
  };

  const handleCargarDemo = () => {
    const demos = generarFacturasDemo(perfilCodigo);
    setFacturas((prev) => [...prev, ...demos]);
    setSeleccionadaId(demos[2].id); // Seleccionar la fila amarilla para mostrar la revisión en vivo
    setMensajeGlobal(null);
  };

  const handleDescargarExcel = () => {
    descargarExcelFacturas(facturas, perfilCodigo);
    analytics.excelDescargado(facturas.length);
    setMostrarFeedback(true);
  };

  const handleVerificarPin = async (e: React.FormEvent) => {
    e.preventDefault();
    const limpio = pinInput.trim();
    if (!limpio) {
      setPinError('Ingresa tu código de despacho.');
      return;
    }
    setVerificandoPin(true);
    setPinError(null);
    try {
      const resp = await fetch('/api/leer-factura', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'verify-pin', accessPin: limpio }),
      });
      const data = (await resp.json().catch(() => ({}))) as {
        valid?: boolean;
        error?: string;
      };
      if (!resp.ok || !data.valid) {
        setPinError(data.error || 'Código de despacho inválido o inactivo.');
        return;
      }
      guardarPinDespacho(limpio);
      setAccessPin(limpio);
      setPinInput('');
      setMostrarModalPin(false);
      setMensajeGlobal(null);
    } catch {
      setPinError('No pudimos verificar el código en este momento.');
    } finally {
      setVerificandoPin(false);
    }
  };

  const handleSalirPin = () => {
    guardarPinDespacho('');
    setAccessPin('');
    setMostrarModalPin(false);
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#F8F7F4] text-zinc-900">
      {/* Header limpio estilo Papel Contable / Swiss Ledger */}
      <header className="sticky top-0 z-30 border-b border-[#E5E2DC] bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#166534] text-white shadow-sm">
              <FileSpreadsheet className="h-5 w-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-sm font-bold tracking-tight text-zinc-900 sm:text-base">
                  Facturas a Excel{' '}
                  <span className="font-medium text-[#166534]">· Multi-País LatAm</span>
                </h1>
                <span className="rounded-full border border-[#BBF7D0] bg-[#DCFCE7] px-2 py-0.5 text-[10px] font-semibold text-[#166534]">
                  Acceso Anticipado
                </span>
              </div>
              <p className="text-[11px] text-[#636059]">
                Extracción IA + Validación matemática determinista · Sin almacenamiento propio
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Selector de perfil fiscal */}
            <label className="flex items-center gap-2 rounded-lg border border-[#E5E2DC] bg-[#F8F7F4] px-2.5 py-1.5 text-xs transition hover:border-[#D6D1C7]">
              <Globe2 className="h-4 w-4 text-[#166534]" />
              <span className="hidden text-[#636059] sm:inline">Perfil fiscal:</span>
              <select
                value={perfilCodigo}
                onChange={(e) => setPerfilCodigo(e.target.value as CodigoPerfilFiscal)}
                className="bg-transparent font-semibold text-zinc-900 focus:outline-none"
                aria-label="Selector de perfil fiscal"
              >
                {LISTA_PERFILES_FISCALES.map((p) => (
                  <option key={p.codigo} value={p.codigo} className="bg-white text-zinc-900">
                    {p.nombre}
                  </option>
                ))}
              </select>
            </label>

            {/* Indicador de cuota o Plan Despacho */}
            {tieneAccesoDespacho ? (
              <button
                type="button"
                onClick={() => {
                  setPinError(null);
                  setMostrarModalPin(true);
                }}
                className="flex items-center gap-1.5 rounded-lg border border-[#BBF7D0] bg-[#DCFCE7] px-3 py-1.5 text-xs font-semibold text-[#166534] transition hover:bg-[#BBF7D0]/70"
                title="Plan Despacho activo (clic para gestionar código)"
              >
                <KeyRound className="h-3.5 w-3.5 text-[#166534]" />
                Plan Despacho ✓
              </button>
            ) : (
              <>
                <div
                  className="flex items-center gap-1.5 rounded-lg border border-[#E5E2DC] bg-white px-3 py-1.5 text-xs"
                  title="Cuota gratuita diaria por sesión"
                >
                  <ShieldCheck className="h-4 w-4 text-[#166534]" />
                  <span className="font-mono font-semibold text-zinc-900">
                    {cuota.restantes}/{LIMITE_DIARIO_GRATIS}
                  </span>
                  <span className="text-[#636059]">gratis hoy</span>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setPinError(null);
                    setMostrarModalPin(true);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E2DC] bg-white px-2.5 py-1.5 text-xs font-medium text-zinc-700 transition hover:border-[#166534]/40 hover:text-[#166534]"
                  title="¿Ya tienes código de despacho? Ingrésalo aquí"
                >
                  <KeyRound className="h-3.5 w-3.5 text-[#166534]" />
                  <span className="hidden sm:inline">Acceso despacho</span>
                </button>
              </>
            )}

            {facturas.length > 0 && (
              <button
                type="button"
                onClick={handleLimpiarTodo}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E2DC] bg-white px-2.5 py-1.5 text-xs font-medium text-[#636059] transition hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Limpiar
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Contenido principal */}
      <main className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col gap-5 px-4 py-6 sm:px-6">
        {mensajeGlobal && (
          <div className="rounded-lg border border-amber-300 bg-amber-50 px-4 py-2.5 text-xs font-medium text-amber-900">
            {mensajeGlobal}
          </div>
        )}

        {/* Zona de carga */}
        <ZonaCarga
          restantesHoy={cuota.restantes}
          limiteDiario={cuota.limite}
          tieneAccesoDespacho={tieneAccesoDespacho}
          procesando={procesando}
          cola={cola}
          onArchivosSeleccionados={procesarArchivos}
          onCargarDemo={handleCargarDemo}
          onAbrirVideo={() => {
            analytics.videoDemoClic();
            setMostrarVideoDemo(true);
          }}
        />

        {/* Vista de revisión en pantalla partida (Desktop) */}
        {facturas.length > 0 && (
          <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
            <div
              className={
                facturaSeleccionada ? 'xl:col-span-7 2xl:col-span-8' : 'xl:col-span-12'
              }
            >
              <TablaFacturas
                facturas={facturas}
                perfil={perfilActual}
                seleccionadaId={seleccionadaId}
                onSeleccionar={setSeleccionadaId}
                onActualizarCampo={handleActualizarCampo}
                onEliminar={handleEliminarFactura}
              />
            </div>

            {/* Panel lateral fijo en desktop */}
            {facturaSeleccionada && (
              <aside className="hidden xl:col-span-5 xl:block 2xl:col-span-4">
                <div className="sticky top-20">
                  <VisorDocumento
                    factura={facturaSeleccionada}
                    onCerrar={() => setSeleccionadaId(null)}
                  />
                </div>
              </aside>
            )}
          </div>
        )}

        {/* Modal de vista previa en móvil / tablet */}
        {facturaSeleccionada && (
          <div
            className="fixed inset-0 z-40 flex items-center justify-center bg-black/80 p-3 backdrop-blur-sm xl:hidden"
            onClick={() => setSeleccionadaId(null)}
          >
            <div onClick={(e) => e.stopPropagation()} className="w-full max-w-3xl">
              <VisorDocumento
                factura={facturaSeleccionada}
                onCerrar={() => setSeleccionadaId(null)}
                esModal
              />
            </div>
          </div>
        )}

        {/* Barra de resumen y exportación */}
        <BarraResumenExport
          facturas={facturas}
          onDescargarExcel={handleDescargarExcel}
        />

        {/* Encuesta rápida de 1 clic después de descargar el Excel */}
        <TarjetaFeedback
          visible={mostrarFeedback}
          onCerrar={() => setMostrarFeedback(false)}
        />
      </main>

      {/* Banner discreto para despachos contables (WhatsApp móvil / WhatsApp Web + QR en PC) */}
      <ContactoDespacho />

      {/* Modal con video demo de YouTube */}
      <ModalVideoDemo
        abierto={mostrarVideoDemo}
        onCerrar={() => setMostrarVideoDemo(false)}
      />

      {/* Modal de código de acceso para despachos */}
      {mostrarModalPin && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/50 p-4 backdrop-blur-sm"
          onClick={() => setMostrarModalPin(false)}
        >
          <div
            className="w-full max-w-sm rounded-xl border border-[#E5E2DC] bg-white p-5 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <KeyRound className="h-4 w-4 text-[#166534]" />
                <h3 className="text-sm font-semibold text-zinc-900">
                  {tieneAccesoDespacho ? 'Plan Despacho Activo' : 'Acceso privado para despachos'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setMostrarModalPin(false)}
                className="rounded-md p-1 text-[#636059] transition hover:bg-[#F8F7F4] hover:text-zinc-900"
                aria-label="Cerrar"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {tieneAccesoDespacho ? (
              <div className="mt-3 space-y-4">
                <p className="text-xs leading-relaxed text-[#636059]">
                  Tu código <span className="font-mono font-semibold text-[#166534]">{accessPin}</span> está activo. Puedes procesar facturas sin el límite diario gratuito.
                </p>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={handleSalirPin}
                    className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-medium text-rose-700 transition hover:bg-rose-100"
                  >
                    Cerrar sesión de código
                  </button>
                  <button
                    type="button"
                    onClick={() => setMostrarModalPin(false)}
                    className="rounded-lg bg-zinc-900 px-3.5 py-2 text-xs font-medium text-white transition hover:bg-zinc-800"
                  >
                    Listo
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleVerificarPin} className="mt-3 space-y-3">
                <p className="text-xs leading-relaxed text-[#636059]">
                  Ingresa el código asignado a tu despacho contable para desbloquear el límite diario.
                </p>
                <input
                  type="text"
                  value={pinInput}
                  onChange={(e) => setPinInput(e.target.value)}
                  placeholder="Ej. LOPEZ2026"
                  autoFocus
                  className="w-full rounded-lg border border-[#D6D1C7] bg-[#F8F7F4] px-3 py-2 font-mono text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-[#166534] focus:bg-white focus:outline-none"
                />
                {pinError && <p className="text-xs font-medium text-rose-600">{pinError}</p>}
                <div className="flex justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setMostrarModalPin(false)}
                    className="rounded-lg border border-[#E5E2DC] bg-white px-3.5 py-2 text-xs font-medium text-zinc-700 transition hover:bg-[#F8F7F4]"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={verificandoPin}
                    className="rounded-lg bg-[#166534] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#14532D] disabled:opacity-50"
                  >
                    {verificandoPin ? 'Verificando...' : 'Activar acceso'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
