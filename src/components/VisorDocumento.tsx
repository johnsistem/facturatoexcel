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
      <div className="flex h-full min-h-[420px] flex-col items-center justify-center rounded-xl border border-slate-800 bg-slate-900/50 p-6 text-center text-slate-400">
        <FileText className="mb-3 h-10 w-10 text-slate-600" />
        <p className="text-sm font-medium text-slate-300">Vista previa del comprobante</p>
        <p className="mt-1 max-w-xs text-xs text-slate-500">
          Haz clic en cualquier fila de la tabla para ver la foto o PDF original a la par y verificar los números.
        </p>
      </div>
    );
  }

  const esPdf = factura.mimeType === 'application/pdf';
  const esOk = factura.validacion.estado === 'OK';

  return (
    <div
      className={`flex flex-col overflow-hidden rounded-xl border border-slate-800 bg-slate-900 ${
        esModal ? 'h-[90vh] w-full max-w-3xl shadow-2xl' : 'h-full min-h-[520px]'
      }`}
    >
      {/* Barra superior del visor */}
      <div className="flex flex-col gap-2 border-b border-slate-800 bg-slate-950/70 px-3.5 py-2.5">
        <div className="flex items-center justify-between gap-2">
          <p className="truncate text-xs font-semibold text-slate-100">{factura.nombreArchivo}</p>
          <div className="flex shrink-0 items-center gap-1">
            {!esPdf && (
              <>
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.max(0.5, Number((z - 0.25).toFixed(2))))}
                  className="rounded-md p-1.5 text-slate-400 transition hover:bg-slate-800 hover:text-slate-100"
                  title="Alejar"
                >
                  <ZoomOut className="h-4 w-4" />
                </button>
                <span className="w-11 text-center font-mono text-[11px] text-slate-300">
                  {Math.round(zoom * 100)}%
                </span>
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.min(3, Number((z + 0.25).toFixed(2))))}
                  className="rounded-md p-1.5 text-slate-400 transition hover:bg-slate-800 hover:text-slate-100"
                  title="Acercar"
                >
                  <ZoomIn className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setRotacion((r) => (r + 90) % 360)}
                  className="rounded-md p-1.5 text-slate-400 transition hover:bg-slate-800 hover:text-slate-100"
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
                  className="rounded-md p-1.5 text-slate-400 transition hover:bg-slate-800 hover:text-slate-100"
                  title="Restablecer zoom"
                >
                  <Maximize2 className="h-4 w-4" />
                </button>
              </>
            )}

            <button
              type="button"
              onClick={onCerrar}
              className="ml-1 rounded-md p-1.5 text-slate-400 transition hover:bg-slate-800 hover:text-slate-100"
              title="Cerrar vista previa"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <p className="text-[11px] text-slate-400">
          Confianza IA:{' '}
          <span className="font-medium capitalize text-slate-200">{factura.datos.confianza}</span>
          {factura.datos.tasa_impuesto_detectada !== null && (
            <> · Tasa detectada: {factura.datos.tasa_impuesto_detectada}%</>
          )}
        </p>
      </div>

      {/* Diagnóstico de validación */}
      <div
        className={`border-b px-3.5 py-2 text-xs ${
          esOk
            ? 'border-emerald-500/20 bg-emerald-500/10 text-emerald-200'
            : 'border-amber-500/25 bg-amber-500/10 text-amber-200'
        }`}
      >
        <div className="flex items-start gap-2">
          {esOk ? (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
          ) : (
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
          )}
          <div className="space-y-1">
            <p className="font-medium">
              {esOk
                ? 'Validación matemática OK (cuadra dentro de ±0.05).'
                : 'Requiere revisión antes de exportar:'}
            </p>
            {!esOk && (
              <ul className="list-disc space-y-0.5 pl-4 text-[11px] text-amber-100/90">
                {factura.validacion.alertas.map((alerta, i) => (
                  <li key={i}>{alerta}</li>
                ))}
              </ul>
            )}
            {factura.datos.observacion && (
              <p className="text-[11px] text-slate-300">
                <span className="font-medium text-slate-200">Nota IA:</span> {factura.datos.observacion}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Área de visualización de imagen o PDF */}
      <div className="relative flex-1 overflow-auto bg-slate-950 p-3">
        {esPdf ? (
          <iframe
            src={factura.previewUrl}
            title={`Vista previa de ${factura.nombreArchivo}`}
            className="h-full min-h-[420px] w-full rounded-lg border border-slate-800 bg-white"
          />
        ) : (
          <div className="flex min-h-full items-center justify-center">
            <img
              src={factura.previewUrl}
              alt={`Comprobante ${factura.nombreArchivo}`}
              className="max-w-none rounded-md shadow-xl transition-transform duration-150"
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
