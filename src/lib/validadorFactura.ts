import type {
  CodigoPerfilFiscal,
  FacturaExtraida,
  ResultadoValidacion,
} from '../types/factura';
import { obtenerPerfilFiscal } from './perfilesFiscales';

export const TOLERANCIA_SUMA = 0.05;
export const TOLERANCIA_IMPUESTO_PERFIL = 1.0;

const REGEX_FECHA_ISO = /^\d{4}-\d{2}-\d{2}$/;

function esFechaIsoValida(fecha: string | null | undefined): boolean {
  if (!fecha || !REGEX_FECHA_ISO.test(fecha.trim())) {
    return false;
  }
  const [anioStr, mesStr, diaStr] = fecha.trim().split('-');
  const anio = Number(anioStr);
  const mes = Number(mesStr);
  const dia = Number(diaStr);
  if (anio < 1990 || anio > 2100 || mes < 1 || mes > 12 || dia < 1 || dia > 31) {
    return false;
  }
  const date = new Date(Date.UTC(anio, mes - 1, dia));
  return (
    date.getUTCFullYear() === anio &&
    date.getUTCMonth() === mes - 1 &&
    date.getUTCDate() === dia
  );
}

function redondear2(valor: number): number {
  return Math.round((valor + Number.EPSILON) * 100) / 100;
}

function numeroSeguro(valor: unknown): number {
  if (typeof valor !== 'number' || !Number.isFinite(valor)) {
    return 0;
  }
  return valor;
}

/**
 * Validador matemático y contable 100% determinista (sin IA).
 *
 * Reglas:
 * 1. Verifica suma: | (subtotal_gravado + subtotal_exento + impuesto) - total | <= 0.05
 * 2. Si el usuario eligió un perfil fiscal específico con tasa definida y subtotal_gravado > 0,
 *    verifica coherencia del impuesto con la tasa del país (tolerancia ±1.00).
 * 3. Verifica que exista una fecha válida (YYYY-MM-DD) y total > 0.
 * 4. Verifica que ningún monto sea negativo.
 * 5. Verifica nivel de confianza: si es "baja", exige revisión humana.
 */
export function validarFactura(
  factura: FacturaExtraida,
  codigoPerfil: CodigoPerfilFiscal = 'AUTO'
): ResultadoValidacion {
  const alertas: string[] = [];

  const subtotalGravado = numeroSeguro(factura.subtotal_gravado);
  const subtotalExento = numeroSeguro(factura.subtotal_exento);
  const impuesto = numeroSeguro(factura.impuesto);
  const total = numeroSeguro(factura.total);

  if (subtotalGravado < 0 || subtotalExento < 0 || impuesto < 0 || total < 0) {
    alertas.push('Existen montos negativos que requieren verificación.');
  }

  if (!esFechaIsoValida(factura.fecha)) {
    alertas.push('Fecha faltante o con formato inválido (esperado YYYY-MM-DD).');
  }

  if (total <= 0) {
    alertas.push('El total debe ser mayor que 0.');
  }

  const sumaCalculada = redondear2(subtotalGravado + subtotalExento + impuesto);
  const diferenciaMatematica = redondear2(Math.abs(sumaCalculada - total));

  if (diferenciaMatematica > TOLERANCIA_SUMA) {
    alertas.push(
      `Descuadre matemático de ${diferenciaMatematica.toFixed(2)} (Gravado + Exento + Impuesto = ${sumaCalculada.toFixed(2)} vs Total ${total.toFixed(2)}).`
    );
  }

  const perfil = obtenerPerfilFiscal(codigoPerfil);
  let diferenciaImpuesto: number | null = null;

  if (perfil.tasaImpuesto !== null && subtotalGravado > 0) {
    const impuestoEsperado = redondear2(subtotalGravado * (perfil.tasaImpuesto / 100));
    diferenciaImpuesto = redondear2(Math.abs(impuesto - impuestoEsperado));
    if (diferenciaImpuesto > TOLERANCIA_IMPUESTO_PERFIL) {
      alertas.push(
        `Impuesto (${impuesto.toFixed(2)}) no coincide con ${perfil.nombreImpuesto} esperado (${impuestoEsperado.toFixed(2)}, dif. ${diferenciaImpuesto.toFixed(2)}).`
      );
    }
  }

  if (factura.confianza === 'baja') {
    alertas.push('Confianza de lectura baja: verifica los números contra el comprobante original.');
  }

  const estado = alertas.length === 0 ? 'OK' : 'REVISAR';

  return {
    estado,
    diferenciaMatematica,
    diferenciaImpuesto,
    alertas,
  };
}
