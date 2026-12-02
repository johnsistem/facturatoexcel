import { useEffect, useState } from 'react';
import { ExternalLink, MessageCircle, QrCode, X } from 'lucide-react';
import QRCode from 'qrcode';
import {
  CONTACTO_CONFIG,
  obtenerUrlWhatsAppMovil,
  obtenerUrlWhatsAppWeb,
} from '../config/contacto';
import { analytics } from '../lib/analytics';

export function ContactoDespacho() {
  const [mostrarQr, setMostrarQr] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');

  const urlMovil = obtenerUrlWhatsAppMovil();
  const urlWeb = obtenerUrlWhatsAppWeb();

  useEffect(() => {
    if (!mostrarQr || qrDataUrl) return;
    QRCode.toDataURL(urlMovil, {
      width: 240,
      margin: 2,
      color: {
        dark: '#0f172a',
        light: '#ffffff',
      },
    })
      .then((dataUrl) => setQrDataUrl(dataUrl))
      .catch(() => setQrDataUrl(''));
  }, [mostrarQr, qrDataUrl, urlMovil]);

  return (
    <>
      <footer className="mt-8 border-t border-slate-800/80 bg-slate-900/40">
        <div className="mx-auto flex max-w-[1440px] flex-col items-center justify-between gap-3 px-4 py-4 text-center sm:flex-row sm:px-6 sm:text-left">
          <p className="text-xs text-slate-400">
            ¿Procesas <strong className="text-slate-200">50 a 500 facturas al mes</strong> o quieres
            esta herramienta privada para tu despacho?
          </p>

          <div className="flex flex-wrap items-center justify-center gap-2">
            {/* Botón directo en móvil (wa.me abre la app nativa) */}
            <a
              href={urlMovil}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => analytics.contactoClic('whatsapp_movil')}
              className="inline-flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-1.5 text-xs font-medium text-emerald-300 transition hover:bg-emerald-500/20 sm:hidden"
            >
              <MessageCircle className="h-4 w-4" />
              Contáctanos por WhatsApp
            </a>

            {/* Opciones sin fricción en PC: WhatsApp Web + QR rápido */}
            <a
              href={urlWeb}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => analytics.contactoClic('whatsapp_web')}
              className="hidden items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-1.5 text-xs font-medium text-emerald-300 transition hover:bg-emerald-500/20 sm:inline-flex"
            >
              <MessageCircle className="h-4 w-4" />
              WhatsApp Web
              <ExternalLink className="h-3 w-3 opacity-75" />
            </a>

            <button
              type="button"
              onClick={() => {
                analytics.contactoClic('qr_modal');
                setMostrarQr(true);
              }}
              className="hidden items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/80 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-slate-600 hover:bg-slate-800 sm:inline-flex"
              title="Escanea el código QR desde tu celular para abrir WhatsApp al instante"
            >
              <QrCode className="h-4 w-4 text-emerald-400" />
              QR rápido
            </button>
          </div>
        </div>
      </footer>

      {/* Modal QR rápido para escritorio */}
      {mostrarQr && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={() => setMostrarQr(false)}
        >
          <div
            className="w-full max-w-sm rounded-xl border border-slate-800 bg-slate-900 p-5 text-center shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-100">
                Escanea para escribir por WhatsApp
              </h3>
              <button
                type="button"
                onClick={() => setMostrarQr(false)}
                className="rounded-md p-1 text-slate-400 transition hover:bg-slate-800 hover:text-slate-100"
                aria-label="Cerrar código QR"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="mt-1.5 text-xs text-slate-400">
              Apunta la cámara de tu celular para abrir el chat con el mensaje prellenado.
            </p>

            <div className="my-4 flex justify-center">
              {qrDataUrl ? (
                <img
                  src={qrDataUrl}
                  alt="Código QR de WhatsApp"
                  className="h-56 w-56 rounded-xl border border-slate-700 bg-white p-2 shadow-inner"
                />
              ) : (
                <div className="flex h-56 w-56 items-center justify-center rounded-xl border border-slate-800 bg-slate-950 text-xs text-slate-500">
                  Generando QR...
                </div>
              )}
            </div>

            <p className="font-mono text-xs text-slate-400">
              +{CONTACTO_CONFIG.whatsappNumero}
            </p>

            <div className="mt-4 flex items-center justify-center gap-2">
              <a
                href={urlWeb}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => analytics.contactoClic('whatsapp_web')}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-medium text-white transition hover:bg-emerald-500"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                Abrir WhatsApp Web
              </a>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
