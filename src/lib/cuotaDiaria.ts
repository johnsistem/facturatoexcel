export const LIMITE_DIARIO_GRATIS = 5;

const STORAGE_KEY = 'facturas_a_excel_cuota_v1';

interface EstadoCuota {
  fecha: string;
  usadas: number;
}

function fechaHoyLocal(): string {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export function obtenerEstadoCuota(): { usadas: number; restantes: number; limite: number } {
  const hoy = fechaHoyLocal();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return { usadas: 0, restantes: LIMITE_DIARIO_GRATIS, limite: LIMITE_DIARIO_GRATIS };
    }
    const parsed = JSON.parse(raw) as Partial<EstadoCuota>;
    if (parsed.fecha !== hoy || typeof parsed.usadas !== 'number') {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ fecha: hoy, usadas: 0 }));
      return { usadas: 0, restantes: LIMITE_DIARIO_GRATIS, limite: LIMITE_DIARIO_GRATIS };
    }
    const usadas = Math.max(0, Math.min(LIMITE_DIARIO_GRATIS, parsed.usadas));
    return {
      usadas,
      restantes: Math.max(0, LIMITE_DIARIO_GRATIS - usadas),
      limite: LIMITE_DIARIO_GRATIS,
    };
  } catch {
    return { usadas: 0, restantes: LIMITE_DIARIO_GRATIS, limite: LIMITE_DIARIO_GRATIS };
  }
}

export function consumirCuota(cantidad = 1): { usadas: number; restantes: number; limite: number } {
  const hoy = fechaHoyLocal();
  const actual = obtenerEstadoCuota();
  const usadas = Math.min(LIMITE_DIARIO_GRATIS, actual.usadas + cantidad);
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ fecha: hoy, usadas }));
  } catch {
    // Ignorar si el navegador bloquea localStorage
  }
  return {
    usadas,
    restantes: Math.max(0, LIMITE_DIARIO_GRATIS - usadas),
    limite: LIMITE_DIARIO_GRATIS,
  };
}
