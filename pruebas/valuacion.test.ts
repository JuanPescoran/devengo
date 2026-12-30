import { describe, expect, it } from 'vitest';
import { EJEMPLO, resolver, type Caso } from '../src/nucleo';

const conFechas: Caso = { ...EJEMPLO, plazo: { emision: '2026-01-15', vencimiento: '2031-01-15', pagosPorAnio: 2 } };
const valuar = (fechaValuacion: string, cambios: Partial<Caso> = {}) => resolver({ ...conFechas, ...cambios, fechaValuacion }).valuacion!;

describe('valuación entre fechas de pago', () => {
  it('en la emisión el precio sucio es el precio y no hay interés corrido', () => {
    const v = valuar('2026-01-15');
    expect(v.precioSucio).toBeCloseTo(958.3827, 4);
    expect(v.interesCorrido).toBe(0);
  });

  it('a medio periodo, con base 360', () => {
    const v = valuar('2026-04-15');
    const cupon = 1000 * (Math.sqrt(1.05) - 1);
    expect(v.fraccion).toBe(0.5);
    expect(v.precioSucio).toBeCloseTo(resolver(conFechas).precio * 1.06 ** 0.25, 8);
    expect(v.interesCorrido).toBeCloseTo(cupon / 2, 10);
    expect(v.precioLimpio).toBeCloseTo(v.precioSucio - cupon / 2, 10);
  });

  it('con base 365 cuenta días de calendario', () => {
    const v = valuar('2026-04-15', { baseDias: 365 });
    expect([v.diasTranscurridos, v.diasPeriodo]).toEqual([90, 181]);
  });

  it('en una fecha de pago ya no incluye ese cupón', () => {
    const v = valuar('2026-07-15');
    expect(v.periodo).toBe(2);
    expect(v.fraccion).toBe(0);
    expect(v.precioSucio).toBeLessThan(970);
  });

  it('en gracia total no hay cupón corrido', () => {
    expect(valuar('2026-04-15', { gracia: { periodos: 2, tipo: 'total' } }).interesCorrido).toBe(0);
  });

  it('respeta el fin de mes', () => {
    const r = resolver({ ...conFechas, plazo: { emision: '2026-08-31', vencimiento: '2028-02-29', pagosPorAnio: 2 } });
    expect(r.flujo.map((f) => f.fecha)).toEqual(['2027-02-28', '2027-08-31', '2028-02-29']);
  });

  it.each(['2025-12-31', '2031-01-15', '2026-02-30'])('rechaza la fecha %s', (fecha) => {
    expect(() => valuar(fecha)).toThrow(/fecha/i);
  });

  it('pide fechas si el plazo está en años', () => {
    expect(() => resolver({ ...EJEMPLO, fechaValuacion: '2026-04-15' })).toThrow('fechas de emisión');
  });
});

describe('fines de mes desiguales', () => {
  it.each([
    ['2025-12-30', '2030-06-30', '2026-06-30', '2026-12-30'],
    ['2026-08-28', '2027-02-28', '2027-02-28', undefined],
    ['2026-08-28', '2027-08-28', '2027-02-28', '2027-08-28'],
    ['2026-08-30', '2028-02-29', '2027-02-28', '2027-08-30'],
    ['2026-06-30', '2027-06-30', '2026-12-31', '2027-06-30'],
  ])('de %s a %s', (emision, vencimiento, primero, segundo) => {
    const r = resolver({ ...EJEMPLO, plazo: { emision, vencimiento, pagosPorAnio: 2 } });
    expect([r.flujo[0]?.fecha, r.flujo[1]?.fecha]).toEqual([primero, segundo]);
  });
});

it('30E/360 cuenta el día 31 como 30', () => {
  const r = resolver({ ...EJEMPLO, plazo: { emision: '2026-08-31', vencimiento: '2027-08-31', pagosPorAnio: 2 }, fechaValuacion: '2026-10-15' });
  expect([r.valuacion!.diasTranscurridos, r.valuacion!.diasPeriodo]).toEqual([45, 178]);
});

it('la capitalización diaria usa la base de días elegida', () => {
  const diaria = { ...EJEMPLO, mercado: { tipo: 'nominal', pct: 36, capitalizacion: 'diaria' } as const };
  expect(resolver({ ...diaria, baseDias: 365 }).teaMercadoPct).toBeCloseTo(((1 + 0.36 / 365) ** 365 - 1) * 100, 10);
  expect(resolver(diaria).teaMercadoPct).toBeCloseTo(((1 + 0.36 / 360) ** 360 - 1) * 100, 10);
});
