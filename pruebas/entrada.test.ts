import { describe, expect, it } from 'vitest';
import { EJEMPLO, ErrorDeEntrada, leerColumna, resolver, tir, type Caso } from '../src/nucleo';

const malos: [string, unknown, string][] = [
  ['nominal cero', { nominal: 0 }, 'nominal'],
  ['nominal vacío', { nominal: Number.NaN }, 'nominal'],
  ['frecuencia rara', { plazo: { anios: 5, pagosPorAnio: 5 } }, 'plazo.pagosPorAnio'],
  ['periodos no enteros', { plazo: { anios: 2.3, pagosPorAnio: 2 } }, 'plazo.anios'],
  ['plazo enorme', { plazo: { anios: 500, pagosPorAnio: 12 } }, 'plazo.anios'],
  ['periodo irregular', { plazo: { emision: '2026-01-10', vencimiento: '2031-01-15', pagosPorAnio: 2 } }, 'plazo.emision'],
  ['fechas al revés', { plazo: { emision: '2031-01-15', vencimiento: '2026-01-15', pagosPorAnio: 2 } }, 'plazo.vencimiento'],
  ['gracia de todo el plazo', { gracia: { periodos: 10, tipo: 'total' } }, 'gracia.periodos'],
  ['gracia partida', { gracia: { periodos: 1.5, tipo: 'total' } }, 'gracia.periodos'],
  ['tasa negativa', { mercado: { tipo: 'efectiva', pct: -1 } }, 'mercado.pct'],
  ['capitalización inventada', { cupon: { tipo: 'nominal', pct: 5, capitalizacion: 'semanal' } }, 'cupon.capitalizacion'],
  ['método inventado', { metodo: 'americano' }, 'metodo'],
  ['costo sin pagador', { costos: [{ nombre: 'x', pct: 1, paga: 'otro' }] }, 'costos[0].paga'],
  ['colocación cero', { colocacionPct: 0 }, 'colocacionPct'],
  ['costos que se comen todo', { costos: [{ nombre: 'x', pct: 99, paga: 'emisor' }] }, 'costos'],
  ['saldo que se dispara', { plazo: { anios: 100, pagosPorAnio: 12 }, cupon: { tipo: 'efectiva', pct: 1000 }, gracia: { periodos: 1199, tipo: 'total' } }, 'cupon.pct'],
];

describe('entradas malas', () => {
  it.each(malos)('%s: nombra el dato', (_, cambio, campo) => {
    try {
      resolver({ ...EJEMPLO, ...(cambio as Partial<Caso>) });
      expect.unreachable('tenía que fallar');
    } catch (error) {
      expect(error).toBeInstanceOf(ErrorDeEntrada);
      expect((error as ErrorDeEntrada).campo).toBe(campo);
    }
  });

  it('tir explica cuando no hay cambio de signo', () => {
    expect(() => tir([10, 110], -5, 1)).toThrow('cambio de signo');
    expect(() => tir([0, 0], 100, 1)).toThrow('cambio de signo');
  });

  it('tir halla tasas negativas', () => {
    expect(tir([0, 100], 121, 1).pct).toBeCloseTo((Math.sqrt(100 / 121) - 1) * 100, 10);
  });

  it('una tasa que sale cero se muestra como cero', () => {
    const plana = resolver({ ...EJEMPLO, mercado: { tipo: 'efectiva', pct: 0 }, colocacionPct: undefined, costos: [] });
    expect(plana.trea.pct).toBe(0);
  });

  it('no modifica el caso', () => {
    const copia = structuredClone(EJEMPLO);
    resolver(EJEMPLO);
    expect(EJEMPLO).toEqual(copia);
  });
});

it.each([
  ['costos que no son lista', { costos: {} }, 'costos'],
  ['costo vacío', { costos: [null] }, 'costos[0]'],
  ['gracia sin periodos', { gracia: { tipo: 'total' } }, 'gracia.periodos'],
])('uso sin tipos, %s', (_, cambio, campo) => {
  expect(() => resolver({ ...EJEMPLO, ...(cambio as unknown as Partial<Caso>) })).toThrow(expect.objectContaining({ name: 'ErrorDeEntrada', campo }));
});

it('leer una línea con muchos espacios es rápido', { timeout: 1000 }, () => {
  expect(() => leerColumna(`1${' '.repeat(200000)}1`)).toThrow('Fila 1');
});
