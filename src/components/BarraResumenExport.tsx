import { useState } from 'react';
import { Download, AlertTriangle, CheckCircle2 } from 'lucide-react';
import type { FacturaItem } from '../types/factura';

interface BarraResumenExportProps {
  facturas: FacturaItem[];
  onDescargarExcel: () => void;
}

export function BarraResumenExport({
  facturas,
  onDescargarExcel,
}: BarraResumenExportProps) {
  const [mostrarConfirmacion, setMostrarConfirmacion] = useState(false);

  if (facturas.length === 0) return null;

  const okCount = facturas.filter((f) => f.validacion.estado === 'OK').length;
  const revisarCount = facturas.length - okCount;

  // Agrupar totales por moneda (siempre destacando NIO y USD si existen)
  const totalesPorMoneda = facturas.reduce<Record<string, number>>((acc, item) => {
    const moneda = (item.datos.moneda || 'N/A').toUpperCase();
    acc[moneda] = (acc[moneda] ?? 0) + (Number(item.datos.total) || 0);
    return acc;
  }, {});

  const monedasOrdenadas = Object.keys(totalesPorMoneda).sort((a, b) => {
    if (a === 'NIO') return -1;
    if (b === 'NIO') return 1;
    if (a === 'USD') return -1;
    if (b === 'USD') return 1;
    return a.localeCompare(b);
  });

  const handleClickDescargar = () => {
    if (revisarCount > 0) {
      setMostrarConfirmacion(true);
    } else {
      onDescargarExcel();
    }
  };

  return (
    <>
      <section className="rounded-xl border border-slate-800 bg-slate-900/90 p-4 shadow-lg shadow-black/25 backdrop-blur">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          {/* Totales por moneda + contadores de semáforo */}
          <div className="flex flex-wrap items-center gap-3">
            {monedasOrdenadas.map((moneda) => (
              <div
                key={moneda}
                className="rounded-lg border border-slate-800 bg-slate-950/80 px-3.5 py-2"
              >
                <span className="block text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  Total {moneda}
                </span>
                <span className="font-mono text-base font-bold text-slate-100">
                  {totalesPorMoneda[moneda].toLocaleString('es-NI', {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                </span>
              </div>
            ))}

            <div className="flex items-center gap-2 rounded-lg border border-slate-800 bg-slate-950/60 px-3 py-2 text-xs">
              <span className="inline-flex items-center gap-1.5 font-medium text-emerald-300">
                <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                {okCount} OK
              </span>
              <span className="text-slate-700">|</span>
              <span
                className={`inline-flex items-center gap-1.5 font-medium ${
                  revisarCount > 0 ? 'text-amber-300' : 'text-slate-400'
                }`}
              >
                <AlertTriangle
                  className={`h-4 w-4 ${revisarCount > 0 ? 'text-amber-400' : 'text-slate-500'}`}
                />
                {revisarCount} Por revisar
              </span>
            </div>
          </div>

          {/* Botón principal de exportación */}
          <button
            type="button"
            onClick={handleClickDescargar}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-600 px-5 py-3 text-sm font-semibold text-white shadow-md shadow-emerald-950/50 transition hover:bg-emerald-500 active:scale-[0.99]"
          >
            <Download className="h-4 w-4" />
            Descargar Excel (.xlsx)
          </button>
        </div>
      </section>

      {/* Modal de aviso amable si hay filas en amarillo */}
      {mostrarConfirmacion && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={() => setMostrarConfirmacion(false)}
        >
          <div
            className="w-full max-w-md rounded-xl border border-amber-500/30 bg-slate-900 p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-amber-500/15 text-amber-400">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-slate-100">
                  Hay {revisarCount}{' '}
                  {revisarCount === 1 ? 'factura marcada' : 'facturas marcadas'} para revisar
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                  Te recomendamos hacer clic en las filas en amarillo para compararlas con la foto original y cuadrar los montos antes de llevarlas a contabilidad.
                </p>
              </div>
            </div>

            <div className="mt-5 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setMostrarConfirmacion(false)}
                className="rounded-lg border border-slate-700 bg-slate-800 px-4 py-2 text-xs font-medium text-slate-200 transition hover:bg-slate-700"
              >
                Revisar primero
              </button>
              <button
                type="button"
                onClick={() => {
                  setMostrarConfirmacion(false);
                  onDescargarExcel();
                }}
                className="rounded-lg bg-amber-500 px-4 py-2 text-xs font-semibold text-slate-950 transition hover:bg-amber-400"
              >
                Descargar de todas formas
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
