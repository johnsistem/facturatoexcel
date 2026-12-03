/**
 * Telemetría ligera y privada desde el día 1.
 * Compatible automáticamente con Google Analytics 4 (window.gtag)
 * y Vercel Web Analytics (window.va).
 *
 * REGLA ESTRICTA: Nunca enviar datos personales, montos, proveedores,
 * RUC/NIT ni nombres de archivo en los eventos.
 */

export type EventoTelemetria =
  | {
      nombre: 'factura_procesada';
      params: { estado: 'ok' | 'revisar' };
    }
  | {
      nombre: 'excel_descargado';
      params: { cantidad_filas: number };
    }
  | {
      nombre: 'cuota_gratis_alcanzada';
      params?: Record<string, never>;
    }
  | {
      nombre: 'contacto_clic';
      params: { canal: 'whatsapp_movil' | 'whatsapp_web' | 'qr_modal' | 'feedback_whatsapp' };
    }
  | {
      nombre: 'feedback_usuario';
      params: { voto: 'si' | 'casi' | 'no' };
    };

declare global {
  interface Window {
    gtag?: (
      command: 'event',
      eventName: string,
      eventParams?: Record<string, string | number | boolean>
    ) => void;
    va?: (
      event: 'event',
      properties: { name: string; data?: Record<string, string | number | boolean> }
    ) => void;
  }
}

export function trackEvent(evento: EventoTelemetria): void {
  if (typeof window === 'undefined') return;

  const data = evento.params ? { ...evento.params } : undefined;

  try {
    // Google Analytics 4 (gtag.js)
    if (typeof window.gtag === 'function') {
      window.gtag('event', evento.nombre, data);
    }

    // Vercel Analytics (@vercel/analytics)
    if (typeof window.va === 'function') {
      window.va('event', {
        name: evento.nombre,
        ...(data ? { data } : {}),
      });
    }

    if (import.meta.env.DEV) {
      console.debug('[analytics]', evento.nombre, data ?? {});
    }
  } catch {
    // La telemetría nunca debe interrumpir el flujo del usuario
  }
}

export const analytics = {
  facturaProcesada(estado: 'ok' | 'revisar') {
    trackEvent({ nombre: 'factura_procesada', params: { estado } });
  },
  excelDescargado(cantidadFilas: number) {
    trackEvent({
      nombre: 'excel_descargado',
      params: { cantidad_filas: cantidadFilas },
    });
  },
  cuotaGratisAlcanzada() {
    trackEvent({ nombre: 'cuota_gratis_alcanzada' });
  },
  contactoClic(canal: 'whatsapp_movil' | 'whatsapp_web' | 'qr_modal' | 'feedback_whatsapp') {
    trackEvent({ nombre: 'contacto_clic', params: { canal } });
  },
  feedbackUsuario(voto: 'si' | 'casi' | 'no') {
    trackEvent({ nombre: 'feedback_usuario', params: { voto } });
  },
};
