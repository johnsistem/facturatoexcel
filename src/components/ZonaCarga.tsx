import { useRef, useState, type DragEvent, type ChangeEvent } from 'react';
import {
  Camera,
  FileUp,
  Lock,
  CheckCircle2,
  AlertCircle,
  Loader2,
  MessageCircle,
  PlayCircle,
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
  onAbrirVideo: () => void;
}

export function ZonaCarga({
  restantesHoy,
  limiteDiario,
  tieneAccesoDespacho,
  procesando,
  cola,
  onArchivosSeleccionados,
  onCargarDemo,
  onAbrirVideo,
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
    <section className="rounded-xl border border-[#E5E2DC] bg-white p-5 shadow-[0_1px_3px_rgba(24,24,27,0.04)]">
      {/* Micro-guía de 3 pasos */}
      <div className="mb-4 flex flex-wrap items-center justify-center gap-x-5 gap-y-1.5 text-[11px] font-medium text-[#636059]">
        <span className="inline-flex items-center gap-1.5">
          <span className="flex h-4 w-4 items-center justify-center rounded-full bg-[#DCFCE7] font-mono text-[10px] font-bold text-[#166534]">
            1
          </span>
          Sube fotos o PDFs
        </span>
        <span className="hidden text-[#D6D1C7] sm:inline">→</span>
        <span className="inline-flex items-center gap-1.5">
          <span className="flex h-4 w-4 items-center justify-center rounded-full bg-[#DCFCE7] font-mono text-[10px] font-bold text-[#166534]">
            2
          </span>
          Verifica con el comprobante a la par
        </span>
        <span className="hidden text-[#D6D1C7] sm:inline">→</span>
        <span className="inline-flex items-center gap-1.5">
          <span className="flex h-4 w-4 items-center justify-center rounded-full bg-[#DCFCE7] font-mono text-[10px] font-bold text-[#166534]">
            3
          </span>
          Descarga tu Excel con fórmulas
        </span>
      </div>

      <div
        onDragOver={(e) => {
          e.preventDefault();
          if (!sinCuota && !procesando) setArrastrando(true);
        }}
        onDragLeave={() => setArrastrando(false)}
        onDrop={handleDrop}
        className={`relative rounded-xl border-2 border-dashed p-6 text-center transition-colors ${
          arrastrando
            ? 'border-[#166534] bg-[#DCFCE7]/35'
            : sinCuota
              ? 'border-[#E5E2DC] bg-[#F8F7F4]/80'
              : 'border-[#D6D1C7] bg-[#F8F7F4]/60 hover:border-[#166534]/50 hover:bg-[#F8F7F4]'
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
          <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#BBF7D0] bg-[#DCFCE7] text-[#166534]">
            <FileUp className="h-5 w-5" />
          </div>

          <div>
            <h2 className="text-base font-semibold tracking-tight text-zinc-900">
              {sinCuota
                ? 'Has completado tus 5 facturas gratuitas de evaluación diaria'
                : 'Arrastra tus facturas aquí o selecciónalas desde tu dispositivo'}
            </h2>
            <p className="mt-1 text-xs text-[#636059]">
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
                className="inline-flex items-center gap-2 rounded-lg bg-[#166534] px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-[#14532D]"
              >
                <MessageCircle className="h-4 w-4" />
                Solicitar plan para despacho
              </a>
            )}
            <button
              type="button"
              disabled={sinCuota || procesando}
              onClick={() => inputArchivosRef.current?.click()}
              className="inline-flex items-center gap-2 rounded-lg bg-[#166534] px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-[#14532D] disabled:cursor-not-allowed disabled:bg-zinc-200 disabled:text-zinc-500"
            >
              <FileUp className="h-4 w-4" />
              Subir fotos o PDFs
            </button>

            <button
              type="button"
              disabled={sinCuota || procesando}
              onClick={() => inputCamaraRef.current?.click()}
              className="inline-flex items-center gap-2 rounded-lg border border-[#D6D1C7] bg-white px-4 py-2 text-sm font-medium text-zinc-800 shadow-sm transition hover:border-zinc-400 hover:bg-[#F8F7F4] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Camera className="h-4 w-4 text-[#166534]" />
              Tomar foto (móvil)
            </button>

            <button
              type="button"
              disabled={procesando}
              onClick={onCargarDemo}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E2DC] bg-white px-3 py-2 text-xs font-medium text-[#636059] transition hover:border-[#D6D1C7] hover:text-zinc-900 disabled:opacity-50"
              title="Carga 3 facturas de ejemplo en memoria para probar la validación y exportación sin consumir cuota"
            >
              <Sparkles className="h-3.5 w-3.5 text-amber-600" />
              Probar con ejemplo
            </button>

            <button
              type="button"
              onClick={onAbrirVideo}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E2DC] bg-white px-3 py-2 text-xs font-medium text-[#166534] transition hover:border-[#166534]/40 hover:bg-[#DCFCE7]/40"
              title="Mira en menos de 1 minuto cómo convierte facturas a Excel"
            >
              <PlayCircle className="h-3.5 w-3.5 text-[#166534]" />
              Ver video demo
            </button>
          </div>

          <p className="mt-1 max-w-lg text-[11px] leading-relaxed text-[#78746C]">
            1 factura por archivo (puedes subir varios PDFs o fotos a la vez). ¿Necesitas dividir un
            PDF con muchas facturas juntas o columnas a la medida de tu sistema contable?{' '}
            <a
              href={obtenerUrlWhatsAppConMensaje(
                'Hola, me interesa Facturas a Excel con soporte para PDFs con varias facturas juntas o columnas personalizadas para mi sistema contable.'
              )}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => analytics.contactoClic('whatsapp_movil')}
              className="font-semibold text-[#166534] underline decoration-[#166534]/40 underline-offset-2 transition hover:text-[#14532D]"
            >
              Contáctanos por WhatsApp
            </a>
            .
          </p>
        </div>
      </div>

      {/* Banner transparente de procesamiento y privacidad */}
      <div className="mt-3 flex items-start justify-center gap-2 text-center text-xs text-[#636059]">
        <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#166534]" />
        <span className="max-w-3xl leading-relaxed">
          No guardamos tus facturas en servidores propios. La evaluación gratuita (5/día) procesa
          con la API estándar de Google; los planes para despachos operan con entorno privado y
          confidencial.
        </span>
      </div>

      {/* Barra de progreso por factura procesada */}
      {cola.length > 0 && (
        <div className="mt-4 space-y-2 border-t border-[#E5E2DC] pt-4">
          <div className="flex items-center justify-between text-xs text-[#636059]">
            <span className="font-semibold text-zinc-800">Progreso del lote actual</span>
            <span className="font-mono">
              {cola.filter((c) => c.estado === 'completado').length} / {cola.length} completadas
            </span>
          </div>

          <div className="space-y-2">
            {cola.map((item) => (
              <div
                key={item.id}
                className="rounded-lg border border-[#E5E2DC] bg-[#F8F7F4] px-3 py-2"
              >
                <div className="flex items-center justify-between gap-3 text-xs">
                  <div className="flex min-w-0 items-center gap-2">
                    {item.estado === 'completado' && (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-[#166534]" />
                    )}
                    {item.estado === 'error' && (
                      <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
                    )}
                    {(item.estado === 'pendiente' ||
                      item.estado === 'comprimiendo' ||
                      item.estado === 'procesando' ||
                      item.estado === 'reintentando') && (
                      <Loader2 className="h-4 w-4 shrink-0 animate-spin text-[#166534]" />
                    )}
                    <span className="truncate font-medium text-zinc-900">{item.nombreArchivo}</span>
                  </div>

                  <span
                    className={`shrink-0 font-mono text-[11px] font-medium ${
                      item.estado === 'error'
                        ? 'text-rose-700'
                        : item.estado === 'completado'
                          ? 'text-[#166534]'
                          : item.estado === 'reintentando'
                            ? 'text-amber-700'
                            : 'text-[#636059]'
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

                <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#E5E2DC]">
                  <div
                    className={`h-full transition-all duration-300 ${
                      item.estado === 'error'
                        ? 'bg-rose-500'
                        : item.estado === 'completado'
                          ? 'bg-[#166534]'
                          : 'bg-[#15803D]'
                    }`}
                    style={{ width: `${item.progreso}%` }}
                  />
                </div>

                {item.mensajeError && (
                  <p className="mt-1.5 text-[11px] font-medium text-rose-700">{item.mensajeError}</p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
