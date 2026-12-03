/**
 * Configuración centralizada de contacto para despachos contables.
 * Define VITE_WHATSAPP_NUMBER en .env / Vercel (formato internacional sin +, ej: 50588888888).
 */

const NUMERO_POR_DEFECTO = '50588888888';

export const CONTACTO_CONFIG = {
  whatsappNumero: (import.meta.env.VITE_WHATSAPP_NUMBER || NUMERO_POR_DEFECTO).replace(
    /[^\d]/g,
    ''
  ),
  mensajePrellenado:
    'Hola, probé Facturas a Excel (LatAm) y me interesa información para procesar 50 a 500 facturas al mes o tener una versión privada para mi despacho contable.',
} as const;

export const DESCARGO_RESPONSABILIDAD =
  'Herramienta de apoyo para digitación y revisión. Verifica siempre los datos contra el documento original antes de presentar declaraciones fiscales.';

export function obtenerUrlWhatsAppConMensaje(mensaje: string): string {
  const texto = encodeURIComponent(mensaje);
  return `https://wa.me/${CONTACTO_CONFIG.whatsappNumero}?text=${texto}`;
}

export function obtenerUrlWhatsAppMovil(): string {
  return obtenerUrlWhatsAppConMensaje(CONTACTO_CONFIG.mensajePrellenado);
}

export function obtenerUrlWhatsAppWeb(): string {
  const texto = encodeURIComponent(CONTACTO_CONFIG.mensajePrellenado);
  return `https://web.whatsapp.com/send?phone=${CONTACTO_CONFIG.whatsappNumero}&text=${texto}`;
}
