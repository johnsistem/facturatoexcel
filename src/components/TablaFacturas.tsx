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
    <div className="overflow-hidden rounded-xl border border-[#E5E2DC] bg-white shadow-[0_1px_3px_rgba(24,24,27,0.04)]">
      <div className="flex items-center justify-between border-b border-[#E5E2DC] bg-[#F8F7F4]/60 px-4 py-3">
        <div>
          <h2 className="text-sm font-semibold text-zinc-900">
            Revisión asistida ({facturas.length}{' '}
            {facturas.length === 1 ? 'factura' : 'facturas'})
          </h2>
          <p className="text-xs text-[#636059]">
            Haz clic en una fila para ver la foto original. Al editar cualquier número, el semáforo se recalcula al instante.
          </p>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[920px] border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-[#E5E2DC] bg-[#F8F7F4] text-[11px] font-semibold uppercase tracking-wider text-[#636059]">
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

          <tbody className="divide-y divide-[#ECE9E2]">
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
                      ? 'bg-[#DCFCE7]/35 ring-1 ring-inset ring-[#166534]/30'
                      : !esOk
                        ? 'bg-amber-50/45 hover:bg-amber-50/80'
                        : 'bg-white hover:bg-[#F8F7F4]'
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
                        className={`inline-flex w-fit items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                          esOk
                            ? 'bg-[#DCFCE7] text-[#166534] ring-1 ring-[#BBF7D0]'
                            : 'bg-[#FEF3C7] text-[#92400E] ring-1 ring-[#FDE68A]'
                        }`}
                      >
                        <span
                          className={`h-2 w-2 rounded-full ${
                            esOk ? 'bg-[#166534]' : 'bg-[#D97706]'
                          }`}
                        />
                        {esOk ? 'OK' : 'REVISAR'}
                      </span>
                      {!esOk && item.validacion.alertas[0] && (
                        <span className="max-w-[145px] truncate text-[10px] font-medium text-[#92400E]">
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
                      className="w-[104px] rounded border border-[#E5E2DC] bg-white px-2 py-1 font-mono text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-[#166534] focus:outline-none"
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
                      className="w-[108px] rounded border border-[#E5E2DC] bg-white px-2 py-1 font-mono text-xs text-zinc-900 focus:border-[#166534] focus:outline-none"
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
                      className="w-[122px] rounded border border-[#E5E2DC] bg-white px-2 py-1 font-mono text-xs text-zinc-900 focus:border-[#166534] focus:outline-none"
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
                      className="w-[165px] rounded border border-[#E5E2DC] bg-white px-2 py-1 text-xs text-zinc-900 focus:border-[#166534] focus:outline-none"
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
                      className="w-[58px] rounded border border-[#E5E2DC] bg-white px-2 py-1 text-center font-mono text-xs font-medium uppercase text-zinc-900 focus:border-[#166534] focus:outline-none"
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
                      className="w-[92px] rounded border border-[#E5E2DC] bg-white px-2 py-1 text-right font-mono text-xs text-zinc-900 focus:border-[#166534] focus:outline-none"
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
                      className="w-[82px] rounded border border-[#E5E2DC] bg-white px-2 py-1 text-right font-mono text-xs text-zinc-900 focus:border-[#166534] focus:outline-none"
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
                      className="w-[82px] rounded border border-[#E5E2DC] bg-white px-2 py-1 text-right font-mono text-xs text-zinc-900 focus:border-[#166534] focus:outline-none"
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
                          ? 'border-[#BBF7D0] bg-[#DCFCE7]/30 text-[#14532D] focus:border-[#166534]'
                          : 'border-amber-400 bg-amber-50 text-[#92400E] focus:border-amber-600'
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
                        className="rounded p-1.5 text-[#636059] transition hover:bg-[#DCFCE7] hover:text-[#166534]"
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
                        className="rounded p-1.5 text-[#78746C] transition hover:bg-rose-50 hover:text-rose-600"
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
      <div className="flex items-start gap-2 border-t border-[#E5E2DC] bg-[#F8F7F4] px-4 py-2.5 text-[11px] text-[#636059]">
        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#78746C]" />
        <p>{DESCARGO_RESPONSABILIDAD}</p>
      </div>
    </div>
  );
}
