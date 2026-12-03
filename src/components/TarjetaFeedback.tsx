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
      className="rounded-xl border border-[#BBF7D0] bg-white px-4 py-3.5 shadow-[0_1px_3px_rgba(24,24,27,0.05)]"
    >
      <div className="flex items-start justify-between gap-3">
        {!voto ? (
          <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-semibold text-zinc-900">
                Excel descargado · ¿Te sirvió el archivo generado?
              </p>
              <p className="text-xs text-[#636059]">
                Tu voto de 1 clic nos ayuda a mejorar la herramienta (sin enviar datos de tus facturas).
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => handleVotar('si')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#BBF7D0] bg-[#DCFCE7] px-3 py-1.5 text-xs font-semibold text-[#166534] transition hover:bg-[#BBF7D0]/80"
              >
                <ThumbsUp className="h-3.5 w-3.5" />
                Sí, me ahorró tiempo
              </button>
              <button
                type="button"
                onClick={() => handleVotar('casi')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#FDE68A] bg-[#FEF3C7] px-3 py-1.5 text-xs font-semibold text-[#92400E] transition hover:bg-[#FDE68A]/80"
              >
                <Meh className="h-3.5 w-3.5" />
                Casi, faltó algo
              </button>
              <button
                type="button"
                onClick={() => handleVotar('no')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-100"
              >
                <ThumbsDown className="h-3.5 w-3.5" />
                No me funcionó
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-2.5">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#166534]" />
              <div>
                <p className="text-sm font-semibold text-zinc-900">
                  {voto === 'si'
                    ? '¡Gracias! Nos alegra que te haya ahorrado tiempo.'
                    : '¡Gracias por avisarnos! Queremos corregir lo que faltó.'}
                </p>
                <p className="text-xs text-[#636059]">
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
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-[#166534] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#14532D]"
            >
              <MessageCircle className="h-3.5 w-3.5" />
              {voto === 'si' ? 'Escribir por WhatsApp' : 'Contarnos qué faltó'}
            </a>
          </div>
        )}

        <button
          type="button"
          onClick={onCerrar}
          className="rounded-md p-1 text-[#78746C] transition hover:bg-[#F8F7F4] hover:text-zinc-900"
          aria-label="Cerrar encuesta"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </section>
  );
}
