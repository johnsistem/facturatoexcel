import type { CodigoPerfilFiscal, FacturaItem } from '../types/factura';
import { validarFactura } from './validadorFactura';

function crearSvgComprobante(lineas: string[]): string {
  const tspans = lineas
    .map(
      (linea, idx) =>
        `<text x="24" y="${42 + idx * 24}" fill="#1e293b" font-family="monospace" font-size="13">${linea
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;')}</text>`
    )
    .join('');

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="420" height="${
    64 + lineas.length * 24
  }" viewBox="0 0 420 ${64 + lineas.length * 24}">
    <rect width="100%" height="100%" fill="#f8fafc" rx="8"/>
    <rect x="8" y="8" width="404" height="${
      48 + lineas.length * 24
    }" fill="none" stroke="#cbd5e1" stroke-dasharray="4 4" rx="6"/>
    ${tspans}
  </svg>`;

  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export function generarFacturasDemo(perfil: CodigoPerfilFiscal): FacturaItem[] {
  const muestras = [
    {
      id: `demo-1-${Date.now()}`,
      nombreArchivo: 'factura-ferreteria-demo.jpg',
      mimeType: 'image/jpeg',
      previewUrl: crearSvgComprobante([
        'FERRETERIA EL CONSTRUCTOR S.A.',
        'RUC: J0310000123456',
        'FACTURA CONTADO N°: 001-004582',
        'FECHA: 18/11/2026',
        '----------------------------------------',
        'Subtotal Gravado:       C$ 2,000.00',
        'Exento:                 C$     0.00',
        'IVA 15%:                C$   300.00',
        'TOTAL A PAGAR:          C$ 2,300.00',
      ]),
      datos: {
        fecha: '2026-11-18',
        numero_factura: '001-004582',
        id_fiscal_proveedor: 'J0310000123456',
        proveedor: 'Ferretería El Constructor S.A.',
        moneda: 'NIO',
        subtotal_gravado: 2000,
        subtotal_exento: 0,
        impuesto: 300,
        tasa_impuesto_detectada: 15,
        total: 2300,
        confianza: 'alta' as const,
        observacion: '',
      },
    },
    {
      id: `demo-2-${Date.now()}`,
      nombreArchivo: 'factura-hosting-usd-demo.pdf',
      mimeType: 'image/png',
      previewUrl: crearSvgComprobante([
        'CLOUD INFRASTRUCTURE LATAM INC.',
        'ID FISCAL: 3-101-765432',
        'INVOICE N°: INV-2026-8841',
        'DATE: 2026-11-20',
        '----------------------------------------',
        'Taxable Subtotal:       USD  100.00',
        'Exempt Services:        USD   25.00',
        'Tax (0% Export):        USD    0.00',
        'TOTAL DUE:              USD  125.00',
      ]),
      datos: {
        fecha: '2026-11-20',
        numero_factura: 'INV-2026-8841',
        id_fiscal_proveedor: '3-101-765432',
        proveedor: 'Cloud Infrastructure LatAm Inc.',
        moneda: 'USD',
        subtotal_gravado: 0,
        subtotal_exento: 125,
        impuesto: 0,
        tasa_impuesto_detectada: 0,
        total: 125,
        confianza: 'alta' as const,
        observacion: '',
      },
    },
    {
      id: `demo-3-${Date.now()}`,
      nombreArchivo: 'ticket-combustible-borroso.jpg',
      mimeType: 'image/jpeg',
      previewUrl: crearSvgComprobante([
        'ESTACION DE SERVICIO CENTRAL',
        'RUC: J0310000998877',
        'FACTURA N°: 004-019283',
        'FECHA: 22/11/2026',
        '----------------------------------------',
        'Subtotal Gravado:       C$ 1,000.00',
        'IVA 15%:                C$   150.00',
        'TOTAL IMPRESO:          C$ 1,150.00',
        '(Ticket arrugado: IA leyó 1,151.00)',
      ]),
      datos: {
        fecha: '2026-11-22',
        numero_factura: '004-019283',
        id_fiscal_proveedor: 'J0310000998877',
        proveedor: 'Estación de Servicio Central',
        moneda: 'NIO',
        subtotal_gravado: 1000,
        subtotal_exento: 0,
        impuesto: 150,
        tasa_impuesto_detectada: 15,
        total: 1151,
        confianza: 'media' as const,
        observacion: 'El último dígito del total estaba ligeramente arrugado; corrige a 1150 para cuadrar.',
      },
    },
  ];

  return muestras.map((m) => ({
    ...m,
    validacion: validarFactura(m.datos, perfil),
  }));
}
