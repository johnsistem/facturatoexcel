import type { CodigoPerfilFiscal, PerfilFiscal } from '../types/factura';

export const PERFILES_FISCALES: Record<CodigoPerfilFiscal, PerfilFiscal> = {
  AUTO: {
    codigo: 'AUTO',
    nombre: 'Automático (Multi-País)',
    etiquetaCorta: 'Automático',
    etiquetaIdFiscal: 'ID Fiscal Proveedor',
    nombreImpuesto: 'Impuesto (IVA)',
    tasaImpuesto: null,
    monedaPorDefecto: null,
    descripcion: 'Detecta moneda, ID fiscal e impuesto directamente de cada factura.',
  },
  NI: {
    codigo: 'NI',
    nombre: 'Nicaragua (RUC · IVA 15% · NIO)',
    etiquetaCorta: 'Nicaragua',
    etiquetaIdFiscal: 'RUC Proveedor',
    nombreImpuesto: 'IVA (15%)',
    tasaImpuesto: 15,
    monedaPorDefecto: 'NIO',
    descripcion: 'RUC, IVA 15%, Córdobas (NIO) o USD.',
  },
  HN: {
    codigo: 'HN',
    nombre: 'Honduras (RTN · ISV 15% · HNL)',
    etiquetaCorta: 'Honduras',
    etiquetaIdFiscal: 'RTN Proveedor',
    nombreImpuesto: 'ISV (15%)',
    tasaImpuesto: 15,
    monedaPorDefecto: 'HNL',
    descripcion: 'RTN, ISV 15%, Lempiras (HNL).',
  },
  CR: {
    codigo: 'CR',
    nombre: 'Costa Rica (Céd. Jurídica · IVA 13% · CRC)',
    etiquetaCorta: 'Costa Rica',
    etiquetaIdFiscal: 'Cédula Jurídica',
    nombreImpuesto: 'IVA (13%)',
    tasaImpuesto: 13,
    monedaPorDefecto: 'CRC',
    descripcion: 'Cédula Jurídica, IVA 13%, Colones (CRC).',
  },
  GT: {
    codigo: 'GT',
    nombre: 'Guatemala (NIT · IVA 12% · GTQ)',
    etiquetaCorta: 'Guatemala',
    etiquetaIdFiscal: 'NIT Proveedor',
    nombreImpuesto: 'IVA (12%)',
    tasaImpuesto: 12,
    monedaPorDefecto: 'GTQ',
    descripcion: 'NIT, IVA 12%, Quetzales (GTQ).',
  },
  SV: {
    codigo: 'SV',
    nombre: 'El Salvador (NIT · IVA 13% · USD)',
    etiquetaCorta: 'El Salvador',
    etiquetaIdFiscal: 'NIT Proveedor',
    nombreImpuesto: 'IVA (13%)',
    tasaImpuesto: 13,
    monedaPorDefecto: 'USD',
    descripcion: 'NIT, IVA 13%, Dólares (USD).',
  },
  MX: {
    codigo: 'MX',
    nombre: 'México (RFC · IVA 16% · MXN)',
    etiquetaCorta: 'México',
    etiquetaIdFiscal: 'RFC Proveedor',
    nombreImpuesto: 'IVA (16%)',
    tasaImpuesto: 16,
    monedaPorDefecto: 'MXN',
    descripcion: 'RFC, IVA 16%, Pesos Mexicanos (MXN).',
  },
  PA: {
    codigo: 'PA',
    nombre: 'Panamá (RUC · ITBMS 7% · USD)',
    etiquetaCorta: 'Panamá',
    etiquetaIdFiscal: 'RUC Proveedor',
    nombreImpuesto: 'ITBMS (7%)',
    tasaImpuesto: 7,
    monedaPorDefecto: 'USD',
    descripcion: 'RUC, ITBMS 7%, Dólares (USD).',
  },
  OTRO: {
    codigo: 'OTRO',
    nombre: 'Otro país',
    etiquetaCorta: 'Otro',
    etiquetaIdFiscal: 'ID Fiscal Proveedor',
    nombreImpuesto: 'Impuesto',
    tasaImpuesto: null,
    monedaPorDefecto: null,
    descripcion: 'Detección abierta para cualquier país o moneda.',
  },
};

export const LISTA_PERFILES_FISCALES: PerfilFiscal[] = [
  PERFILES_FISCALES.AUTO,
  PERFILES_FISCALES.NI,
  PERFILES_FISCALES.HN,
  PERFILES_FISCALES.CR,
  PERFILES_FISCALES.GT,
  PERFILES_FISCALES.SV,
  PERFILES_FISCALES.MX,
  PERFILES_FISCALES.PA,
  PERFILES_FISCALES.OTRO,
];

export function obtenerPerfilFiscal(codigo?: string | null): PerfilFiscal {
  if (codigo && codigo in PERFILES_FISCALES) {
    return PERFILES_FISCALES[codigo as CodigoPerfilFiscal];
  }
  return PERFILES_FISCALES.AUTO;
}
