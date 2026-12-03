import { useRef, useState, type DragEvent, type ChangeEvent } from 'react';
import {
  Camera,
  FileUp,
  Lock,
  CheckCircle2,
  AlertCircle,
  Loader2,
  MessageCircle,
  Sparkles,
} from 'lucide-react';
import type { ItemColaCarga } from '../types/factura';
import { obtenerUrlWhatsAppConMensaje, obtenerUrlWhatsAppMovil } from '../config/contacto';
import { analytics } from '../lib/analytics';

interface ZonaCargaProps {
  restantesHoy: number;
  limiteDiario: number;
  tieneAccesoDespacho: boolean;
  procesando: boolean;
  cola: ItemColaCarga[];
  onArchivosSeleccionados: (files: File[]) => void;
  onCargarDemo: () => void;
}

export function ZonaCarga({
  restantesHoy,
  limiteDiario,
  tieneAccesoDespacho,
  procesando,
  cola,
  onArchivosSeleccionados,
  onCargarDemo,
}: ZonaCargaProps) {
  const [arrastrando, setArrastrando] = useState(false);
  const inputArchivosRef = useRef<HTMLInputElement>(null);
  const inputCamaraRef = useRef<HTMLInputElement>(null);

  const sinCuota = !tieneAccesoDespacho && restantesHoy <= 0;

  const manejarFiles = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const arr = Array.from(fileList);
    onArchivosSeleccionados(arr);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setArrastrando(false);
    if (sinCuota || procesando) return;
    manejarFiles(e.dataTransfer.files);
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    manejarFiles(e.target.files);
    e.target.value = '';
  };

  return (
    <section className="rounded-xl border border-slate-800 bg-slate-900/70 p-5 shadow-lg shadow-black/20">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          if (!sinCuota && !procesando) setArrastrando(true);
        }}
        onDragLeave={() => setArrastrando(false)}
        onDrop={handleDrop}
        className={`relative rounded-xl border-2 border-dashed p-6 text-center transition-colors ${
          arrastrando
            ? 'border-emerald-400 bg-emerald-500/10'
            : sinCuota
              ? 'border-slate-800 bg-slate-950/60 opacity-75'
              : 'border-slate-700 bg-slate-950/40 hover:border-slate-600'
        }`}
      >
        <input
          ref={inputArchivosRef}
          type="file"
          multiple
          accept="image/jpeg,image/png,image/webp,application/pdf"
          className="hidden"
          onChange={handleFileChange}
          disabled={sinCuota || procesando}
        />
        <input
          ref={inputCamaraRef}
          type="file"
          accept="image/*"
          capture="environment"
          className="hidden"
          onChange={handleFileChange}
          disabled={sinCuota || procesando}
        />

        <div className="mx-auto flex max-w-xl flex-col items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-400 ring-1 ring-emerald-500/20">
            <FileUp className="h-6 w-6" />
          </div>

          <div>
            <h2 className="text-base font-semibold text-slate-100">
              {sinCuota
                ? 'Has completado tus 5 facturas gratuitas de evaluación diaria'
                : 'Arrastra tus facturas aquí o selecciónalas desde tu dispositivo'}
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              {sinCuota
                ? '¿Necesitas procesar de 50 a 500 facturas al mes? Solicita acceso privado para tu despacho.'
                : tieneAccesoDespacho
                  ? 'JPG, PNG, WebP o PDF · Máximo 4 MB por archivo · Plan Despacho activo (sin límite diario)'
                  : `JPG, PNG, WebP o PDF · Máximo 4 MB por archivo · Hasta ${Math.max(0, restantesHoy)} de ${limiteDiario} factura(s) de evaluación disponibles hoy`}
            </p>
          </div>

          <div className="mt-1 flex flex-wrap items-center justify-center gap-2.5">
            {sinCuota && (
              <a
                href={obtenerUrlWhatsAppMovil()}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => analytics.contactoClic('whatsapp_movil')}
                className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-emerald-500"
              >
                <MessageCircle className="h-4 w-4" />
                Solicitar plan para despacho
              </a>
            )}
            <button
              type="button"
              disabled={sinCuota || procesando}
              onClick={() => inputArchivosRef.current?.click()}
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:bg-slate-800 disabled:text-slate-500"
            >
              <FileUp className="h-4 w-4" />
              Subir fotos o PDFs
            </button>

            <button
              type="button"
              disabled={sinCuota || procesando}
              onClick={() => inputCamaraRef.current?.click()}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-800/80 px-4 py-2 text-sm font-medium text-slate-200 transition hover:border-slate-600 hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Camera className="h-4 w-4 text-emerald-400" />
              Tomar foto (móvil)
            </button>

            <button
              type="button"
              disabled={procesando}
              onClick={onCargarDemo}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900 px-3 py-2 text-xs font-medium text-slate-400 transition hover:border-slate-700 hover:text-slate-200 disabled:opacity-50"
              title="Carga 3 facturas de ejemplo en memoria para probar la validación y exportación sin consumir cuota"
            >
              <Sparkles className="h-3.5 w-3.5 text-amber-400" />
              Probar con ejemplo
            </button>
          </div>

          <p className="mt-1 max-w-lg text-[11px] leading-relaxed text-slate-500">
            1 factura por archivo (puedes subir varios PDFs o fotos a la vez). ¿Necesitas dividir un
            PDF con muchas facturas juntas o columnas a la medida de tu sistema contable?{' '}
            <a
              href={obtenerUrlWhatsAppConMensaje(
                'Hola, me interesa Facturas a Excel con soporte para PDFs con varias facturas juntas o columnas personalizadas para mi sistema contable.'
              )}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => analytics.contactoClic('whatsapp_movil')}
              className="font-medium text-emerald-400 underline decoration-emerald-500/40 underline-offset-2 transition hover:text-emerald-300"
            >
              Contáctanos por WhatsApp
            </a>
            .
          </p>
        </div>
      </div>

      {/* Banner transparente de procesamiento y privacidad */}
      <div className="mt-3 flex items-start justify-center gap-2 text-center text-xs text-slate-400">
        <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
        <span className="max-w-3xl leading-relaxed">
          No guardamos tus facturas en servidores propios. La evaluación gratuita (5/día) procesa
          con la API estándar de Google; los planes para despachos operan con entorno privado y
          confidencial.
        </span>
      </div>

      {/* Barra de progreso por factura procesada */}
      {cola.length > 0 && (
        <div className="mt-4 space-y-2 border-t border-slate-800 pt-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span className="font-medium text-slate-300">Progreso del lote actual</span>
            <span>
              {cola.filter((c) => c.estado === 'completado').length} / {cola.length} completadas
            </span>
          </div>

          <div className="space-y-2">
            {cola.map((item) => (
              <div
                key={item.id}
                className="rounded-lg border border-slate-800 bg-slate-950/70 px-3 py-2"
              >
                <div className="flex items-center justify-between gap-3 text-xs">
                  <div className="flex min-w-0 items-center gap-2">
                    {item.estado === 'completado' && (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                    )}
                    {item.estado === 'error' && (
                      <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />
                    )}
                    {(item.estado === 'pendiente' ||
                      item.estado === 'comprimiendo' ||
                      item.estado === 'procesando' ||
                      item.estado === 'reintentando') && (
                      <Loader2 className="h-4 w-4 shrink-0 animate-spin text-sky-400" />
                    )}
                    <span className="truncate font-medium text-slate-200">{item.nombreArchivo}</span>
                  </div>

                  <span
                    className={`shrink-0 font-mono text-[11px] ${
                      item.estado === 'error'
                        ? 'text-rose-400'
                        : item.estado === 'completado'
                          ? 'text-emerald-400'
                          : item.estado === 'reintentando'
                            ? 'text-amber-300'
                            : 'text-slate-400'
                    }`}
                  >
                    {item.estado === 'pendiente' && 'En cola...'}
                    {item.estado === 'comprimiendo' && 'Optimizando imagen...'}
                    {item.estado === 'procesando' && 'Leyendo con IA...'}
                    {item.estado === 'reintentando' && (item.mensajeEstado || 'Reintentando...')}
                    {item.estado === 'completado' && 'Listo'}
                    {item.estado === 'error' && 'Error'}
                  </span>
                </div>

                <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                  <div
                    className={`h-full transition-all duration-300 ${
                      item.estado === 'error'
                        ? 'bg-rose-500'
                        : item.estado === 'completado'
                          ? 'bg-emerald-500'
                          : 'bg-sky-500'
                    }`}
                    style={{ width: `${item.progreso}%` }}
                  />
                </div>

                {item.mensajeError && (
                  <p className="mt-1.5 text-[11px] text-rose-300">{item.mensajeError}</p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
