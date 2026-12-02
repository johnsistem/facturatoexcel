import { Eye, Info, Trash2 } from 'lucide-react';
import type { FacturaExtraida, FacturaItem, PerfilFiscal } from '../types/factura';
import { DESCARGO_RESPONSABILIDAD } from '../config/contacto';

interface TablaFacturasProps {
  facturas: FacturaItem[];
  perfil: PerfilFiscal;
  seleccionadaId: string | null;
  onSeleccionar: (id: string) => void;
  onActualizarCampo: <K extends keyof FacturaExtraida>(
    id: string,
    campo: K,
    valor: FacturaExtraida[K]
  ) => void;
  onEliminar: (id: string) => void;
}

export function TablaFacturas({
  facturas,
  perfil,
  seleccionadaId,
  onSeleccionar,
  onActualizarCampo,
  onEliminar,
}: TablaFacturasProps) {
  if (facturas.length === 0) {
    return null;
  }

  const parseNum = (raw: string): number => {
    const cleaned = raw.replace(/,/g, '.').trim();
    if (cleaned === '') return 0;
    const n = Number(cleaned);
    return Number.isFinite(n) ? n : 0;
  };

  return (
    <div className="overflow-hidden rounded-xl border border-slate-800 bg-slate-900/70 shadow-lg shadow-black/20">
      <div className="flex items-center justify-between border-b border-slate-800 px-4 py-3">
        <div>
          <h2 className="text-sm font-semibold text-slate-100">
            Revisión asistida ({facturas.length}{' '}
            {facturas.length === 1 ? 'factura' : 'facturas'})
          </h2>
          <p className="text-xs text-slate-400">
            Haz clic en una fila para ver la foto original. Al editar cualquier número, el semáforo se recalcula al instante.
          </p>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[920px] border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-slate-800 bg-slate-950/70 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              <th className="px-3 py-2.5">Estado</th>
              <th className="px-2 py-2.5">Fecha</th>
              <th className="px-2 py-2.5">N° Factura</th>
              <th className="px-2 py-2.5">{perfil.etiquetaIdFiscal}</th>
              <th className="px-2 py-2.5">Proveedor</th>
              <th className="px-2 py-2.5">Moneda</th>
              <th className="px-2 py-2.5 text-right">Gravado</th>
              <th className="px-2 py-2.5 text-right">Exento</th>
              <th className="px-2 py-2.5 text-right">{perfil.nombreImpuesto}</th>
              <th className="px-2 py-2.5 text-right">Total</th>
              <th className="px-2 py-2.5 text-center">Acción</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-800/80">
            {facturas.map((item) => {
              const activa = item.id === seleccionadaId;
              const esOk = item.validacion.estado === 'OK';
              const d = item.datos;

              return (
                <tr
                  key={item.id}
                  onClick={() => onSeleccionar(item.id)}
                  className={`cursor-pointer transition-colors ${
                    activa
                      ? 'bg-emerald-500/10 ring-1 ring-inset ring-emerald-500/30'
                      : 'hover:bg-slate-800/50'
                  }`}
                >
                  {/* Semáforo */}
                  <td className="whitespace-nowrap px-3 py-2 align-top">
                    <div className="flex flex-col gap-1">
                      <span
                        title={
                          esOk
                            ? 'Cuadra matemáticamente'
                            : item.validacion.alertas.join(' · ')
                        }
                        className={`inline-flex w-fit items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                          esOk
                            ? 'bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-500/30'
                            : 'bg-amber-500/15 text-amber-300 ring-1 ring-amber-500/35'
                        }`}
                      >
                        <span
                          className={`h-2 w-2 rounded-full ${
                            esOk ? 'bg-emerald-400' : 'bg-amber-400'
                          }`}
                        />
                        {esOk ? 'OK' : 'REVISAR'}
                      </span>
                      {!esOk && item.validacion.alertas[0] && (
                        <span className="max-w-[140px] truncate text-[10px] text-amber-300/80">
                          {item.validacion.alertas[0]}
                        </span>
                      )}
                    </div>
                  </td>

                  {/* Fecha */}
                  <td className="px-1.5 py-2 align-top">
                    <input
                      type="text"
                      value={d.fecha ?? ''}
                      placeholder="YYYY-MM-DD"
                      onClick={(e) => e.stopPropagation()}
                      onFocus={() => onSeleccionar(item.id)}
                      onChange={(e) =>
                        onActualizarCampo(
                          item.id,
                          'fecha',
                          e.target.value.trim() === '' ? null : e.target.value
                        )
                      }
                      className="w-[104px] rounded border border-slate-700/80 bg-slate-950/80 px-2 py-1 font-mono text-xs text-slate-100 focus:border-emerald-500 focus:outline-none"
                    />
                  </td>

                  {/* N° Factura */}
                  <td className="px-1.5 py-2 align-top">
                    <input
                      type="text"
                      value={d.numero_factura}
                      onClick={(e) => e.stopPropagation()}
                      onFocus={() => onSeleccionar(item.id)}
                      onChange={(e) =>
                        onActualizarCampo(item.id, 'numero_factura', e.target.value)
                      }
                      className="w-[108px] rounded border border-slate-700/80 bg-slate-950/80 px-2 py-1 font-mono text-xs text-slate-100 focus:border-emerald-500 focus:outline-none"
                    />
                  </td>

                  {/* ID Fiscal */}
                  <td className="px-1.5 py-2 align-top">
                    <input
                      type="text"
                      value={d.id_fiscal_proveedor}
                      onClick={(e) => e.stopPropagation()}
                      onFocus={() => onSeleccionar(item.id)}
                      onChange={(e) =>
                        onActualizarCampo(item.id, 'id_fiscal_proveedor', e.target.value)
                      }
                      className="w-[122px] rounded border border-slate-700/80 bg-slate-950/80 px-2 py-1 font-mono text-xs text-slate-100 focus:border-emerald-500 focus:outline-none"
                    />
                  </td>

                  {/* Proveedor */}
                  <td className="px-1.5 py-2 align-top">
                    <input
                      type="text"
                      value={d.proveedor}
                      onClick={(e) => e.stopPropagation()}
                      onFocus={() => onSeleccionar(item.id)}
                      onChange={(e) => onActualizarCampo(item.id, 'proveedor', e.target.value)}
                      className="w-[165px] rounded border border-slate-700/80 bg-slate-950/80 px-2 py-1 text-xs text-slate-100 focus:border-emerald-500 focus:outline-none"
                    />
                  </td>

                  {/* Moneda */}
                  <td className="px-1.5 py-2 align-top">
                    <input
                      type="text"
                      value={d.moneda}
                      maxLength={5}
                      onClick={(e) => e.stopPropagation()}
                      onFocus={() => onSeleccionar(item.id)}
                      onChange={(e) =>
                        onActualizarCampo(item.id, 'moneda', e.target.value.toUpperCase())
                      }
                      className="w-[58px] rounded border border-slate-700/80 bg-slate-950/80 px-2 py-1 text-center font-mono text-xs uppercase text-slate-100 focus:border-emerald-500 focus:outline-none"
                    />
                  </td>

                  {/* Subtotal Gravado */}
                  <td className="px-1.5 py-2 align-top">
                    <input
                      type="number"
                      step="0.01"
                      value={d.subtotal_gravado}
                      onClick={(e) => e.stopPropagation()}
                      onFocus={() => onSeleccionar(item.id)}
                      onChange={(e) =>
                        onActualizarCampo(item.id, 'subtotal_gravado', parseNum(e.target.value))
                      }
                      className="w-[92px] rounded border border-slate-700/80 bg-slate-950/80 px-2 py-1 text-right font-mono text-xs text-slate-100 focus:border-emerald-500 focus:outline-none"
                    />
                  </td>

                  {/* Exento */}
                  <td className="px-1.5 py-2 align-top">
                    <input
                      type="number"
                      step="0.01"
                      value={d.subtotal_exento}
                      onClick={(e) => e.stopPropagation()}
                      onFocus={() => onSeleccionar(item.id)}
                      onChange={(e) =>
                        onActualizarCampo(item.id, 'subtotal_exento', parseNum(e.target.value))
                      }
                      className="w-[82px] rounded border border-slate-700/80 bg-slate-950/80 px-2 py-1 text-right font-mono text-xs text-slate-100 focus:border-emerald-500 focus:outline-none"
                    />
                  </td>

                  {/* Impuesto */}
                  <td className="px-1.5 py-2 align-top">
                    <input
                      type="number"
                      step="0.01"
                      value={d.impuesto}
                      onClick={(e) => e.stopPropagation()}
                      onFocus={() => onSeleccionar(item.id)}
                      onChange={(e) =>
                        onActualizarCampo(item.id, 'impuesto', parseNum(e.target.value))
                      }
                      className="w-[82px] rounded border border-slate-700/80 bg-slate-950/80 px-2 py-1 text-right font-mono text-xs text-slate-100 focus:border-emerald-500 focus:outline-none"
                    />
                  </td>

                  {/* Total */}
                  <td className="px-1.5 py-2 align-top">
                    <input
                      type="number"
                      step="0.01"
                      value={d.total}
                      onClick={(e) => e.stopPropagation()}
                      onFocus={() => onSeleccionar(item.id)}
                      onChange={(e) =>
                        onActualizarCampo(item.id, 'total', parseNum(e.target.value))
                      }
                      className={`w-[94px] rounded border px-2 py-1 text-right font-mono text-xs font-semibold focus:outline-none ${
                        esOk
                          ? 'border-slate-700/80 bg-slate-950/80 text-emerald-300 focus:border-emerald-500'
                          : 'border-amber-500/50 bg-amber-950/30 text-amber-200 focus:border-amber-400'
                      }`}
                    />
                  </td>

                  {/* Acciones */}
                  <td className="whitespace-nowrap px-2 py-2 text-center align-top">
                    <div className="flex items-center justify-center gap-1">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSeleccionar(item.id);
                        }}
                        className="rounded p-1.5 text-slate-400 transition hover:bg-slate-800 hover:text-emerald-300"
                        title="Ver comprobante original"
                      >
                        <Eye className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onEliminar(item.id);
                        }}
                        className="rounded p-1.5 text-slate-500 transition hover:bg-slate-800 hover:text-rose-400"
                        title="Eliminar fila"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Descargo de responsabilidad contable al pie de tabla */}
      <div className="flex items-start gap-2 border-t border-slate-800 bg-slate-950/60 px-4 py-2.5 text-[11px] text-slate-400">
        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-500" />
        <p>{DESCARGO_RESPONSABILIDAD}</p>
      </div>
    </div>
  );
}
