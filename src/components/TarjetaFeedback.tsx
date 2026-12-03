import { useState } from 'react';
import { MessageCircle, ThumbsDown, ThumbsUp, Meh, X, CheckCircle2 } from 'lucide-react';
import { analytics } from '../lib/analytics';
import { obtenerUrlWhatsAppConMensaje } from '../config/contacto';

type VotoFeedback = 'si' | 'casi' | 'no';

interface TarjetaFeedbackProps {
  visible: boolean;
  onCerrar: () => void;
}

export function TarjetaFeedback({ visible, onCerrar }: TarjetaFeedbackProps) {
  const [voto, setVoto] = useState<VotoFeedback | null>(null);

  if (!visible) return null;

  const handleVotar = (seleccion: VotoFeedback) => {
    setVoto(seleccion);
    analytics.feedbackUsuario(seleccion);
  };

  const urlWhatsAppPositivo = obtenerUrlWhatsAppConMensaje(
    'Hola, probé Facturas a Excel y sí me ahorró tiempo. Proceso aproximadamente ___ facturas al mes y me gustaría conocer los planes para despachos.'
  );

  const urlWhatsAppMejora = obtenerUrlWhatsAppConMensaje(
    'Hola, probé Facturas a Excel y te comparto qué falló o qué columna me hizo falta: '
  );

  return (
    <section
      aria-label="Encuesta rápida de utilidad"
      className="rounded-xl border border-emerald-500/25 bg-slate-900/90 px-4 py-3.5 shadow-lg shadow-black/25"
    >
      <div className="flex items-start justify-between gap-3">
        {!voto ? (
          <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-semibold text-slate-100">
                Excel descargado · ¿Te sirvió el archivo generado?
              </p>
              <p className="text-xs text-slate-400">
                Tu voto de 1 clic nos ayuda a mejorar la herramienta (sin enviar datos de tus facturas).
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => handleVotar('si')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/35 bg-emerald-500/15 px-3 py-1.5 text-xs font-medium text-emerald-200 transition hover:bg-emerald-500/25"
              >
                <ThumbsUp className="h-3.5 w-3.5" />
                Sí, me ahorró tiempo
              </button>
              <button
                type="button"
                onClick={() => handleVotar('casi')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/35 bg-amber-500/10 px-3 py-1.5 text-xs font-medium text-amber-200 transition hover:bg-amber-500/20"
              >
                <Meh className="h-3.5 w-3.5" />
                Casi, faltó algo
              </button>
              <button
                type="button"
                onClick={() => handleVotar('no')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/35 bg-rose-500/10 px-3 py-1.5 text-xs font-medium text-rose-200 transition hover:bg-rose-500/20"
              >
                <ThumbsDown className="h-3.5 w-3.5" />
                No me funcionó
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-2.5">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
              <div>
                <p className="text-sm font-semibold text-slate-100">
                  {voto === 'si'
                    ? '¡Gracias! Nos alegra que te haya ahorrado tiempo.'
                    : '¡Gracias por avisarnos! Queremos corregir lo que faltó.'}
                </p>
                <p className="text-xs text-slate-400">
                  {voto === 'si'
                    ? '¿Procesas facturas todos los meses? Escríbenos y te contamos sobre la versión privada para despachos.'
                    : 'Cuéntanos en 1 mensaje qué falló o qué columna contable necesitas para tu país.'}
                </p>
              </div>
            </div>

            <a
              href={voto === 'si' ? urlWhatsAppPositivo : urlWhatsAppMejora}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => analytics.contactoClic('feedback_whatsapp')}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-emerald-500"
            >
              <MessageCircle className="h-3.5 w-3.5" />
              {voto === 'si' ? 'Escribir por WhatsApp' : 'Contarnos qué faltó'}
            </a>
          </div>
        )}

        <button
          type="button"
          onClick={onCerrar}
          className="rounded-md p-1 text-slate-500 transition hover:bg-slate-800 hover:text-slate-200"
          aria-label="Cerrar encuesta"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </section>
  );
}
