import { useEffect, useMemo, useState } from 'react';
import {
  FileSpreadsheet,
  Globe2,
  ShieldCheck,
  Trash2,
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
  obtenerEstadoCuota,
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

export default function App() {
  const [perfilCodigo, setPerfilCodigo] = useState<CodigoPerfilFiscal>('AUTO');
  const [facturas, setFacturas] = useState<FacturaItem[]>([]);
  const [seleccionadaId, setSeleccionadaId] = useState<string | null>(null);
  const [cola, setCola] = useState<ItemColaCarga[]>([]);
  const [procesando, setProcesando] = useState(false);
  const [cuota, setCuota] = useState(() => obtenerEstadoCuota());
  const [mensajeGlobal, setMensajeGlobal] = useState<string | null>(null);
  const [mostrarFeedback, setMostrarFeedback] = useState(false);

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

    if (estadoCuota.restantes <= 0) {
      analytics.cuotaGratisAlcanzada();
      setMensajeGlobal(
        'Has alcanzado el límite de 5 facturas gratis por hoy. Vuelve mañana o contáctanos por WhatsApp para un plan de despacho.'
      );
      return;
    }

    const permitidosPorCuota = archivos.slice(0, estadoCuota.restantes);
    if (archivos.length > estadoCuota.restantes) {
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
            resp.status === 503;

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

        const cuotaActualizada = consumirCuota(1);
        setCuota(cuotaActualizada);
        if (cuotaActualizada.restantes === 0) {
          analytics.cuotaGratisAlcanzada();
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

  return (
    <div className="flex min-h-screen flex-col bg-slate-950 text-slate-100">
      {/* Header sobrio para contadores */}
      <header className="sticky top-0 z-30 border-b border-slate-800/90 bg-slate-950/90 backdrop-blur">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-400 ring-1 ring-emerald-500/30">
              <FileSpreadsheet className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-sm font-bold tracking-tight text-slate-100 sm:text-base">
                Facturas a Excel{' '}
                <span className="font-normal text-emerald-400">· Multi-País LatAm</span>
              </h1>
              <p className="text-[11px] text-slate-400">
                Extracción IA + Validación matemática determinista · Sin almacenamiento propio
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Selector de perfil fiscal */}
            <label className="flex items-center gap-2 rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1.5 text-xs">
              <Globe2 className="h-4 w-4 text-emerald-400" />
              <span className="hidden text-slate-400 sm:inline">Perfil fiscal:</span>
              <select
                value={perfilCodigo}
                onChange={(e) => setPerfilCodigo(e.target.value as CodigoPerfilFiscal)}
                className="bg-transparent font-medium text-slate-100 focus:outline-none"
                aria-label="Selector de perfil fiscal"
              >
                {LISTA_PERFILES_FISCALES.map((p) => (
                  <option key={p.codigo} value={p.codigo} className="bg-slate-900 text-slate-100">
                    {p.nombre}
                  </option>
                ))}
              </select>
            </label>

            {/* Indicador de cuota gratis */}
            <div
              className="flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900 px-3 py-1.5 text-xs"
              title="Cuota gratuita diaria por sesión"
            >
              <ShieldCheck className="h-4 w-4 text-emerald-400" />
              <span className="font-mono font-semibold text-slate-100">
                {cuota.restantes}/{LIMITE_DIARIO_GRATIS}
              </span>
              <span className="text-slate-400">gratis hoy</span>
            </div>

            {facturas.length > 0 && (
              <button
                type="button"
                onClick={handleLimpiarTodo}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1.5 text-xs text-slate-400 transition hover:border-rose-500/40 hover:text-rose-300"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Limpiar
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Contenido principal */}
      <main className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col gap-5 px-4 py-5 sm:px-6">
        {mensajeGlobal && (
          <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-200">
            {mensajeGlobal}
          </div>
        )}

        {/* Zona de carga */}
        <ZonaCarga
          restantesHoy={cuota.restantes}
          limiteDiario={cuota.limite}
          procesando={procesando}
          cola={cola}
          onArchivosSeleccionados={procesarArchivos}
          onCargarDemo={handleCargarDemo}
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
    </div>
  );
}
