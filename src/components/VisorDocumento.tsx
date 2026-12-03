import { useState } from 'react';
import {
  ZoomIn,
  ZoomOut,
  RotateCw,
  Maximize2,
  X,
  AlertTriangle,
  CheckCircle2,
  FileText,
} from 'lucide-react';
import type { FacturaItem } from '../types/factura';

interface VisorDocumentoProps {
  factura: FacturaItem | null;
  onCerrar: () => void;
  esModal?: boolean;
}

export function VisorDocumento({ factura, onCerrar, esModal = false }: VisorDocumentoProps) {
  const [zoom, setZoom] = useState(1);
  const [rotacion, setRotacion] = useState(0);

  if (!factura) {
    return (
      <div className="flex h-full min-h-[420px] flex-col items-center justify-center rounded-xl border border-[#E5E2DC] bg-white p-6 text-center text-[#636059]">
        <FileText className="mb-3 h-10 w-10 text-[#C6C0B5]" />
        <p className="text-sm font-semibold text-zinc-900">Vista previa del comprobante</p>
        <p className="mt-1 max-w-xs text-xs text-[#636059]">
          Haz clic en cualquier fila de la tabla para ver la foto o PDF original a la par y verificar los números.
        </p>
      </div>
    );
  }

  const esPdf = factura.mimeType === 'application/pdf';
  const esOk = factura.validacion.estado === 'OK';

  return (
    <div
      className={`flex flex-col overflow-hidden rounded-xl border border-[#E5E2DC] bg-white shadow-[0_1px_3px_rgba(24,24,27,0.06)] ${
        esModal ? 'h-[90vh] w-full max-w-3xl shadow-2xl' : 'h-full min-h-[520px]'
      }`}
    >
      {/* Barra superior del visor */}
      <div className="flex flex-col gap-2 border-b border-[#E5E2DC] bg-[#F8F7F4] px-3.5 py-2.5">
        <div className="flex items-center justify-between gap-2">
          <p className="truncate text-xs font-semibold text-zinc-900">{factura.nombreArchivo}</p>
          <div className="flex shrink-0 items-center gap-1">
            {!esPdf && (
              <>
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.max(0.5, Number((z - 0.25).toFixed(2))))}
                  className="rounded-md p-1.5 text-[#636059] transition hover:bg-[#E5E2DC]/60 hover:text-zinc-900"
                  title="Alejar"
                >
                  <ZoomOut className="h-4 w-4" />
                </button>
                <span className="w-11 text-center font-mono text-[11px] font-medium text-zinc-800">
                  {Math.round(zoom * 100)}%
                </span>
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.min(3, Number((z + 0.25).toFixed(2))))}
                  className="rounded-md p-1.5 text-[#636059] transition hover:bg-[#E5E2DC]/60 hover:text-zinc-900"
                  title="Acercar"
                >
                  <ZoomIn className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setRotacion((r) => (r + 90) % 360)}
                  className="rounded-md p-1.5 text-[#636059] transition hover:bg-[#E5E2DC]/60 hover:text-zinc-900"
                  title="Rotar 90°"
                >
                  <RotateCw className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setZoom(1);
                    setRotacion(0);
                  }}
                  className="rounded-md p-1.5 text-[#636059] transition hover:bg-[#E5E2DC]/60 hover:text-zinc-900"
                  title="Restablecer zoom"
                >
                  <Maximize2 className="h-4 w-4" />
                </button>
              </>
            )}

            <button
              type="button"
              onClick={onCerrar}
              className="ml-1 rounded-md p-1.5 text-[#636059] transition hover:bg-[#E5E2DC]/60 hover:text-zinc-900"
              title="Cerrar vista previa"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <p className="text-[11px] text-[#636059]">
          Confianza IA:{' '}
          <span className="font-semibold capitalize text-zinc-900">{factura.datos.confianza}</span>
          {factura.datos.tasa_impuesto_detectada !== null && (
            <> · Tasa detectada: {factura.datos.tasa_impuesto_detectada}%</>
          )}
        </p>
      </div>

      {/* Diagnóstico de validación */}
      <div
        className={`border-b px-3.5 py-2 text-xs ${
          esOk
            ? 'border-[#BBF7D0] bg-[#DCFCE7]/60 text-[#14532D]'
            : 'border-[#FDE68A] bg-[#FEF3C7]/70 text-[#92400E]'
        }`}
      >
        <div className="flex items-start gap-2">
          {esOk ? (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#166534]" />
          ) : (
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#D97706]" />
          )}
          <div className="space-y-1">
            <p className="font-semibold">
              {esOk
                ? 'Validación matemática OK (cuadra dentro de ±0.05).'
                : 'Requiere revisión antes de exportar:'}
            </p>
            {!esOk && (
              <ul className="list-disc space-y-0.5 pl-4 text-[11px] text-[#92400E]">
                {factura.validacion.alertas.map((alerta, i) => (
                  <li key={i}>{alerta}</li>
                ))}
              </ul>
            )}
            {factura.datos.observacion && (
              <p className="text-[11px] text-zinc-700">
                <span className="font-semibold text-zinc-900">Nota IA:</span> {factura.datos.observacion}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Área de visualización de imagen o PDF sobre gris piedra neutro */}
      <div className="relative flex-1 overflow-auto bg-[#EFECE6] p-3">
        {esPdf ? (
          <iframe
            src={factura.previewUrl}
            title={`Vista previa de ${factura.nombreArchivo}`}
            className="h-full min-h-[420px] w-full rounded-lg border border-[#D6D1C7] bg-white shadow-sm"
          />
        ) : (
          <div className="flex min-h-full items-center justify-center">
            <img
              src={factura.previewUrl}
              alt={`Comprobante ${factura.nombreArchivo}`}
              className="max-w-none rounded-md border border-[#D6D1C7] bg-white shadow-md transition-transform duration-150"
              style={{
                transform: `scale(${zoom}) rotate(${rotacion}deg)`,
                transformOrigin: 'center center',
                maxHeight: zoom === 1 ? '560px' : undefined,
                maxWidth: zoom === 1 ? '100%' : undefined,
              }}
            />
          </div>
        )}
      </div>
    </div>
  );
}
