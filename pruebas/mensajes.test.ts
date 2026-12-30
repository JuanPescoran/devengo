import { describe, expect, it } from 'vitest';
import { comprobar, EJEMPLO, explicar, resolver, tir, type Caso } from '../src/nucleo';

const mensaje = (accion: () => unknown): string => {
  try {
    accion();
  } catch (e) {
    return (e as Error).message;
  }
  throw new Error('no falló');
};

const INTERNOS = /\b(plazo|cupon|mercado|gracia|costos)\.\w|\[\d\]|colocacionPct|primaPct|baseDias|fechaValuacion|pagosPorAnio|saldoInicial/;

describe('los mensajes hablan como la persona', () => {
  it.each<[string, Partial<Caso>]>([
    ['nominal', { nominal: -1 }],
    ['tasa', { cupon: { tipo: 'efectiva', pct: 2000 } }],
    ['tasa ausente', { mercado: undefined }],
    ['años', { plazo: { anios: 0, pagosPorAnio: 2 } }],
    ['gracia', { gracia: { periodos: -1, tipo: 'total' } }],
    ['colocación', { colocacionPct: -1 }],
    ['costo', { costos: [{ nombre: 'x', pct: -1, paga: 'emisor' }] }],
    ['fecha', { plazo: { emision: 'ayer', vencimiento: '2030-01-01', pagosPorAnio: 2 } }],
  ])('%s: sin nombres internos', (_, cambio) => {
    expect(mensaje(() => resolver({ ...EJEMPLO, ...cambio }))).not.toMatch(INTERNOS);
  });

  it('la tasa de retorno imposible tampoco los usa', () => {
    expect(mensaje(() => tir([10, 1010], -1500, 1, 'colocacionPct'))).toMatch('1,500');
    expect(mensaje(() => tir([10, 1010], -1500, 1, 'colocacionPct'))).not.toMatch(INTERNOS);
  });

  it('las cifras llevan coma de miles', () => {
    const r = resolver(EJEMPLO);
    expect(explicar(r, { periodo: 10, columna: 'valorPresente' }).sustitucion).toContain('1,024.695077');
    expect(comprobar(EJEMPLO, 'saldoInicial', [900]).mensaje).toContain('va 1,000.00 y tienes 900.00');
    expect(mensaje(() => resolver({ ...EJEMPLO, nominal: -1 }))).toContain('1,000,000,000,000');
  });
});
