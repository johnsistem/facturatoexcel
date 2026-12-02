import { describe, expect, it } from 'vitest';
import { construirLibroExcel } from './exportarExcel';
import { validarFactura } from './validadorFactura';
import type { FacturaItem } from '../types/factura';

function crearItem(id: string, moneda: string, gravado: number, exento: number, impuesto: number): FacturaItem {
  const datos = {
    fecha: '2026-11-20',
    numero_factura: `F-${id}`,
    id_fiscal_proveedor: 'J0310000123456',
    proveedor: `Proveedor ${id}`,
    moneda,
    subtotal_gravado: gravado,
    subtotal_exento: exento,
    impuesto,
    tasa_impuesto_detectada: 15,
    total: gravado + exento + impuesto,
    confianza: 'alta' as const,
    observacion: '',
  };
  return {
    id,
    nombreArchivo: `${id}.jpg`,
    mimeType: 'image/jpeg',
    previewUrl: '',
    datos,
    validacion: validarFactura(datos, 'NI'),
  };
}

describe('construirLibroExcel', () => {
  it('genera encabezados de Nicaragua y fórmulas vivas =SUM(...) en la fila de TOTALES', () => {
    const items = [
      crearItem('1', 'NIO', 1000, 0, 150),
      crearItem('2', 'NIO', 2000, 100, 300),
    ];

    const wb = construirLibroExcel(items, 'NI');
    const ws = wb.Sheets['Facturas Compras'];

    expect(ws).toBeDefined();
    expect(ws['C1']?.v).toBe('RUC Proveedor');
    expect(ws['H1']?.v).toBe('IVA (15%)');

    // Fila 4 es TOTALES (encabezado en 1, datos en 2..3)
    expect(ws['A4']?.v).toBe('TOTALES');
    expect(ws['F4']?.f).toBe('SUM(F2:F3)');
    expect(ws['G4']?.f).toBe('SUM(G2:G3)');
    expect(ws['H4']?.f).toBe('SUM(H2:H3)');
    expect(ws['I4']?.f).toBe('SUM(I2:I3)');

    // Fila 6 contiene el descargo de responsabilidad contable
    expect(String(ws['A6']?.v)).toContain('Herramienta de apoyo para digitación y revisión');
  });

  it('agrega filas de desglose con =SUMIF(...) cuando hay múltiples monedas (NIO y USD)', () => {
    const items = [
      crearItem('1', 'NIO', 1000, 0, 150),
      crearItem('2', 'USD', 100, 0, 15),
    ];

    const wb = construirLibroExcel(items, 'AUTO');
    const ws = wb.Sheets['Facturas Compras'];

    // Fila 4: TOTALES generales; fila 5: vacía; fila 6: TOTAL NIO; fila 7: TOTAL USD
    expect(ws['A4']?.v).toBe('TOTALES');
    expect(ws['E4']?.v).toBe('MIXTO');
    expect(ws['I4']?.f).toBe('SUM(I2:I3)');

    expect(ws['A6']?.v).toBe('TOTAL NIO');
    expect(ws['I6']?.f).toBe('SUMIF($E$2:$E$3,"NIO",I$2:I$3)');

    expect(ws['A7']?.v).toBe('TOTAL USD');
    expect(ws['I7']?.f).toBe('SUMIF($E$2:$E$3,"USD",I$2:I$3)');
  });
});
