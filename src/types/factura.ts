export type CodigoPerfilFiscal =
  | 'AUTO'
  | 'NI'
  | 'HN'
  | 'CR'
  | 'GT'
  | 'SV'
  | 'MX'
  | 'PA'
  | 'OTRO';

export type NivelConfianza = 'alta' | 'media' | 'baja';

export type EstadoValidacion = 'OK' | 'REVISAR';

export interface PerfilFiscal {
  codigo: CodigoPerfilFiscal;
  nombre: string;
  etiquetaCorta: string;
  etiquetaIdFiscal: string;
  nombreImpuesto: string;
  tasaImpuesto: number | null;
  monedaPorDefecto: string | null;
  descripcion: string;
}

export interface FacturaExtraida {
  fecha: string | null;
  numero_factura: string;
  id_fiscal_proveedor: string;
  proveedor: string;
  moneda: string;
  subtotal_gravado: number;
  subtotal_exento: number;
  impuesto: number;
  tasa_impuesto_detectada: number | null;
  total: number;
  confianza: NivelConfianza;
  observacion: string;
}

export interface ResultadoValidacion {
  estado: EstadoValidacion;
  diferenciaMatematica: number;
  diferenciaImpuesto: number | null;
  alertas: string[];
}

export interface FacturaItem {
  id: string;
  nombreArchivo: string;
  mimeType: string;
  previewUrl: string;
  datos: FacturaExtraida;
  validacion: ResultadoValidacion;
  editadaManualmente?: boolean;
}

export interface ItemColaCarga {
  id: string;
  nombreArchivo: string;
  estado: 'pendiente' | 'comprimiendo' | 'procesando' | 'reintentando' | 'completado' | 'error';
  progreso: number;
  mensajeEstado?: string;
  mensajeError?: string;
}
