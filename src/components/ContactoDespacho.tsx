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
        dark: '#18181b',
        light: '#ffffff',
      },
    })
      .then((dataUrl) => setQrDataUrl(dataUrl))
      .catch(() => setQrDataUrl(''));
  }, [mostrarQr, qrDataUrl, urlMovil]);

  return (
    <>
      <footer className="mt-8 border-t border-[#E5E2DC] bg-white">
        <div className="mx-auto flex max-w-[1440px] flex-col items-center justify-between gap-3 px-4 py-4 text-center sm:flex-row sm:px-6 sm:text-left">
          <p className="text-xs text-[#636059]">
            ¿Procesas <strong className="font-semibold text-zinc-900">50 a 500 facturas al mes</strong> o quieres
            esta herramienta privada para tu despacho?
          </p>

          <div className="flex flex-wrap items-center justify-center gap-2">
            {/* Botón directo en móvil */}
            <a
              href={urlMovil}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => analytics.contactoClic('whatsapp_movil')}
              className="inline-flex items-center gap-2 rounded-lg border border-[#BBF7D0] bg-[#DCFCE7] px-3.5 py-1.5 text-xs font-semibold text-[#166534] transition hover:bg-[#BBF7D0]/80 sm:hidden"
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
              className="hidden items-center gap-2 rounded-lg border border-[#BBF7D0] bg-[#DCFCE7] px-3.5 py-1.5 text-xs font-semibold text-[#166534] transition hover:bg-[#BBF7D0]/80 sm:inline-flex"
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
              className="hidden items-center gap-1.5 rounded-lg border border-[#D6D1C7] bg-white px-3 py-1.5 text-xs font-medium text-zinc-800 transition hover:border-zinc-400 hover:bg-[#F8F7F4] sm:inline-flex"
              title="Escanea el código QR desde tu celular para abrir WhatsApp al instante"
            >
              <QrCode className="h-4 w-4 text-[#166534]" />
              QR rápido
            </button>
          </div>
        </div>
      </footer>

      {/* Modal QR rápido para escritorio */}
      {mostrarQr && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/50 p-4 backdrop-blur-sm"
          onClick={() => setMostrarQr(false)}
        >
          <div
            className="w-full max-w-sm rounded-xl border border-[#E5E2DC] bg-white p-5 text-center shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-zinc-900">
                Escanea para escribir por WhatsApp
              </h3>
              <button
                type="button"
                onClick={() => setMostrarQr(false)}
                className="rounded-md p-1 text-[#636059] transition hover:bg-[#F8F7F4] hover:text-zinc-900"
                aria-label="Cerrar código QR"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="mt-1.5 text-xs text-[#636059]">
              Apunta la cámara de tu celular para abrir el chat con el mensaje prellenado.
            </p>

            <div className="my-4 flex justify-center">
              {qrDataUrl ? (
                <img
                  src={qrDataUrl}
                  alt="Código QR de WhatsApp"
                  className="h-56 w-56 rounded-xl border border-[#E5E2DC] bg-white p-2 shadow-sm"
                />
              ) : (
                <div className="flex h-56 w-56 items-center justify-center rounded-xl border border-[#E5E2DC] bg-[#F8F7F4] text-xs text-[#636059]">
                  Generando QR...
                </div>
              )}
            </div>

            <p className="font-mono text-xs font-medium text-[#636059]">
              +{CONTACTO_CONFIG.whatsappNumero}
            </p>

            <div className="mt-4 flex items-center justify-center gap-2">
              <a
                href={urlWeb}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => analytics.contactoClic('whatsapp_web')}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#166534] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#14532D]"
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
