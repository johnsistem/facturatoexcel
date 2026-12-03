import * as XLSX from 'xlsx';
import type { CodigoPerfilFiscal, FacturaItem } from '../types/factura';
import { obtenerPerfilFiscal } from './perfilesFiscales';
import { DESCARGO_RESPONSABILIDAD } from '../config/contacto';

const FORMATO_MONEDA = '#,##0.00';

function redondear2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

/**
 * Construye el libro Excel (.xlsx) en memoria con columnas contables limpias
 * y fórmulas vivas de Excel (=SUM y =SUMIF cuando hay múltiples monedas).
 */
export function construirLibroExcel(
  facturas: FacturaItem[],
  codigoPerfil: CodigoPerfilFiscal = 'AUTO'
): XLSX.WorkBook {
  const perfil = obtenerPerfilFiscal(codigoPerfil);

  const encabezados = [
    'Fecha',
    'N° Factura',
    perfil.etiquetaIdFiscal,
    'Proveedor',
    'Moneda',
    'Subtotal Gravado',
    'Exento',
    perfil.nombreImpuesto,
    'Total',
    'Estado Validación',
  ];

  const filasDatos = facturas.map((item) => {
    const d = item.datos;
    const estadoTexto =
      item.validacion.estado === 'OK'
        ? 'OK'
        : `REVISAR (${item.validacion.alertas.join(' | ') || 'Verificar'})`;

    return [
      d.fecha ?? '',
      d.numero_factura ?? '',
      d.id_fiscal_proveedor ?? '',
      d.proveedor ?? '',
      (d.moneda || 'N/A').toUpperCase(),
      redondear2(Number(d.subtotal_gravado) || 0),
      redondear2(Number(d.subtotal_exento) || 0),
      redondear2(Number(d.impuesto) || 0),
      redondear2(Number(d.total) || 0),
      estadoTexto,
    ];
  });

  const ws = XLSX.utils.aoa_to_sheet([encabezados, ...filasDatos]);

  const filaInicioDatos = 2; // 1-indexed en Excel (fila 1 = encabezados)
  const filaFinDatos = facturas.length + 1;

  // Aplicar formato numérico a columnas F, G, H, I (índices 5..8)
  for (let r = filaInicioDatos; r <= filaFinDatos; r++) {
    for (const col of ['F', 'G', 'H', 'I']) {
      const ref = `${col}${r}`;
      if (ws[ref]) {
        ws[ref].t = 'n';
        ws[ref].z = FORMATO_MONEDA;
      }
    }
  }

  let filaActual = filaFinDatos + 1;

  // Filas de TOTALES con fórmulas vivas:
  // - Si todas las facturas tienen la misma moneda: una fila TOTALES con =SUM(...)
  // - Si hay múltiples monedas (ej. NIO y USD): filas separadas por moneda con =SUMIF(...)
  //   para evitar sumar contablemente monedas distintas en una sola celda.
  if (facturas.length > 0) {
    const monedas = monedasUnicas(facturas);
    const okCount = facturas.filter((f) => f.validacion.estado === 'OK').length;
    const revCount = facturas.length - okCount;

    if (monedas.length === 1) {
      ws[`A${filaActual}`] = { t: 's', v: 'TOTALES' };
      ws[`E${filaActual}`] = { t: 's', v: monedas[0] };

      for (const col of ['F', 'G', 'H', 'I']) {
        ws[`${col}${filaActual}`] = {
          t: 'n',
          f: `SUM(${col}${filaInicioDatos}:${col}${filaFinDatos})`,
          z: FORMATO_MONEDA,
        };
      }

      ws[`J${filaActual}`] = {
        t: 's',
        v: `${okCount} OK / ${revCount} REVISAR`,
      };

      filaActual += 1;
    } else {
      monedas.forEach((moneda, idx) => {
        ws[`A${filaActual}`] = { t: 's', v: `TOTAL ${moneda}` };
        ws[`E${filaActual}`] = { t: 's', v: moneda };
        for (const col of ['F', 'G', 'H', 'I']) {
          ws[`${col}${filaActual}`] = {
            t: 'n',
            f: `SUMIF($E$${filaInicioDatos}:$E$${filaFinDatos},"${moneda}",${col}$${filaInicioDatos}:${col}$${filaFinDatos})`,
            z: FORMATO_MONEDA,
          };
        }
        if (idx === 0) {
          ws[`J${filaActual}`] = {
            t: 's',
            v: `${okCount} OK / ${revCount} REVISAR`,
          };
        }
        filaActual += 1;
      });
    }
  }

  // Fila de descargo de responsabilidad contable al final de la hoja
  filaActual += 1; // línea en blanco separadora
  ws[`A${filaActual}`] = {
    t: 's',
    v: `AVISO: ${DESCARGO_RESPONSABILIDAD}`,
  };
  ws['!merges'] = [
    ...(ws['!merges'] ?? []),
    {
      s: { r: filaActual - 1, c: 0 },
      e: { r: filaActual - 1, c: 9 },
    },
  ];
  filaActual += 1;

  // Actualizar rango !ref de la hoja para incluir filas de totales y aviso
  const ultimaFila = Math.max(1, filaActual - 1);
  ws['!ref'] = `A1:J${ultimaFila}`;

  // Anchos de columna profesionales para contabilidad
  ws['!cols'] = [
    { wch: 13 }, // Fecha
    { wch: 18 }, // N° Factura
    { wch: 20 }, // ID Fiscal
    { wch: 32 }, // Proveedor
    { wch: 9 },  // Moneda
    { wch: 17 }, // Subtotal Gravado
    { wch: 14 }, // Exento
    { wch: 15 }, // Impuesto
    { wch: 16 }, // Total
    { wch: 28 }, // Estado Validación
  ];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Facturas Compras');
  return wb;
}

function monedasUnicas(facturas: FacturaItem[]): string[] {
  const set = new Set<string>();
  for (const f of facturas) {
    set.add((f.datos.moneda || 'N/A').toUpperCase());
  }
  return Array.from(set);
}

/**
 * Genera y descarga el archivo .xlsx directamente en el navegador (0 servidores).
 */
export function descargarExcelFacturas(
  facturas: FacturaItem[],
  codigoPerfil: CodigoPerfilFiscal = 'AUTO'
): string {
  const wb = construirLibroExcel(facturas, codigoPerfil);
  const hoy = new Date().toISOString().slice(0, 10);
  const nombreArchivo = `facturas-compras-${hoy}.xlsx`;
  XLSX.writeFile(wb, nombreArchivo, { bookType: 'xlsx' });
  return nombreArchivo;
}
