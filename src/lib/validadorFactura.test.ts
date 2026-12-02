import { describe, expect, it } from 'vitest';
import { validarFactura } from './validadorFactura';
import type { FacturaExtraida } from '../types/factura';

const facturaBaseNio: FacturaExtraida = {
  fecha: '2026-11-18',
  numero_factura: '001-004582',
  id_fiscal_proveedor: 'J0310000123456',
  proveedor: 'Ferretería El Constructor S.A.',
  moneda: 'NIO',
  subtotal_gravado: 1000,
  subtotal_exento: 0,
  impuesto: 150,
  tasa_impuesto_detectada: 15,
  total: 1150,
  confianza: 'alta',
  observacion: '',
};

describe('validarFactura (lógica determinista)', () => {
  it('marca OK una factura válida en NIO con IVA 15% exacto', () => {
    const res = validarFactura(facturaBaseNio, 'NI');
    expect(res.estado).toBe('OK');
    expect(res.diferenciaMatematica).toBe(0);
    expect(res.alertas).toHaveLength(0);
  });

  it('permite tolerancia de redondeo de hasta ±0.05 en la suma', () => {
    const conRedondeo: FacturaExtraida = {
      ...facturaBaseNio,
      subtotal_gravado: 100,
      impuesto: 15,
      total: 115.04,
    };
    const res = validarFactura(conRedondeo, 'NI');
    expect(res.estado).toBe('OK');
    expect(res.diferenciaMatematica).toBe(0.04);
  });

  it('marca REVISAR cuando existe un descuadre por 1 córdoba', () => {
    const descuadreUnCordoba: FacturaExtraida = {
      ...facturaBaseNio,
      total: 1151, // 1000 + 0 + 150 = 1150 vs 1151 -> diferencia 1.00
    };
    const res = validarFactura(descuadreUnCordoba, 'NI');
    expect(res.estado).toBe('REVISAR');
    expect(res.diferenciaMatematica).toBe(1);
    expect(res.alertas.some((a) => a.includes('Descuadre matemático'))).toBe(true);
  });

  it('marca OK una factura 100% exenta (subtotal_gravado=0, impuesto=0)', () => {
    const exenta: FacturaExtraida = {
      ...facturaBaseNio,
      proveedor: 'Clínica Médica San José',
      subtotal_gravado: 0,
      subtotal_exento: 850,
      impuesto: 0,
      tasa_impuesto_detectada: 0,
      total: 850,
    };
    const res = validarFactura(exenta, 'NI');
    expect(res.estado).toBe('OK');
    expect(res.diferenciaMatematica).toBe(0);
    expect(res.diferenciaImpuesto).toBeNull();
  });

  it('marca OK una factura en USD válida (modo Automático y perfil El Salvador)', () => {
    const facturaUsd: FacturaExtraida = {
      fecha: '2026-11-20',
      numero_factura: 'DTE-01-000041',
      id_fiscal_proveedor: '0614-120590-101-2',
      proveedor: 'Servicios Tecnológicos Centroamérica',
      moneda: 'USD',
      subtotal_gravado: 200,
      subtotal_exento: 50,
      impuesto: 26, // 13% de 200
      tasa_impuesto_detectada: 13,
      total: 276,
      confianza: 'media',
      observacion: '',
    };

    expect(validarFactura(facturaUsd, 'AUTO').estado).toBe('OK');
    expect(validarFactura(facturaUsd, 'SV').estado).toBe('OK');
  });

  it('marca REVISAR si el impuesto no coincide con la tasa del perfil de país seleccionado', () => {
    const ivaIncorrecto: FacturaExtraida = {
      ...facturaBaseNio,
      subtotal_gravado: 1000,
      impuesto: 100, // Esperado 150 en Nicaragua (15%)
      total: 1100, // La suma cuadra, pero la tasa no corresponde a 15%
    };
    const resNi = validarFactura(ivaIncorrecto, 'NI');
    expect(resNi.estado).toBe('REVISAR');
    expect(resNi.diferenciaImpuesto).toBe(50);

    // En modo Automático no impone una tasa fija si la matemática cuadra
    const resAuto = validarFactura(ivaIncorrecto, 'AUTO');
    expect(resAuto.estado).toBe('OK');
  });

  it('marca REVISAR si falta la fecha, el total es 0 o la confianza es baja', () => {
    expect(validarFactura({ ...facturaBaseNio, fecha: null }, 'AUTO').estado).toBe('REVISAR');
    expect(
      validarFactura(
        { ...facturaBaseNio, subtotal_gravado: 0, impuesto: 0, total: 0 },
        'AUTO'
      ).estado
    ).toBe('REVISAR');
    expect(validarFactura({ ...facturaBaseNio, confianza: 'baja' }, 'AUTO').estado).toBe(
      'REVISAR'
    );
  });
});
