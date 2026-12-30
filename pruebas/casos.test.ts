import { describe, expect, it } from 'vitest';
import { EJEMPLO, resolver, type Caso } from '../src/nucleo';

const nominalSemestral = (pct: number) => ({ tipo: 'nominal', pct, capitalizacion: 'semestral' }) as const;

describe('casos con respuesta publicada o calculada aparte', () => {
  it('31 CFR 356, apéndice B: precio 99.057893', () => {
    const r = resolver({
      nominal: 100,
      plazo: { anios: 30, pagosPorAnio: 2 },
      cupon: nominalSemestral(8.75),
      mercado: nominalSemestral(8.84),
      metodo: 'bullet',
    });
    expect(r.precio).toBeCloseTo(99.057893, 6);
  });

  it('ejemplo de MDURATION de Microsoft: 5.736', () => {
    const r = resolver({
      nominal: 100,
      plazo: { emision: '2008-01-01', vencimiento: '2016-01-01', pagosPorAnio: 2 },
      cupon: nominalSemestral(8),
      mercado: nominalSemestral(9),
      metodo: 'bullet',
      baseDias: 365,
    });
    expect(r.dmod).toBeCloseTo(5.7357, 4);
  });

  it('bullet de clase', () => {
    const r = resolver(EJEMPLO);
    expect(r.precio).toBeCloseTo(958.3827, 4);
    expect(r.dmac).toBeCloseTo(4.4779, 4);
    expect(r.dmod).toBeCloseTo(4.3493, 4);
    expect(r.convexidad).toBeCloseTo(22.3658, 4);
  });

  it('el mismo con método francés', () => {
    const r = resolver({ ...EJEMPLO, metodo: 'frances' });
    for (const fila of r.flujo) expect(fila.cuota).toBeCloseTo(114.08, 2);
    expect(r.precio).toBeCloseTo(975.29, 2);
    expect(r.dmac).toBeCloseTo(2.63, 2);
  });

  it('TREA y TCEA mensuales a 60 periodos coinciden con otro método', () => {
    const caso: Caso = { ...EJEMPLO, plazo: { anios: 5, pagosPorAnio: 12 } };
    const r = resolver(caso);
    const cupon = 1000 * (1.05 ** (1 / 12) - 1);
    const secante = (monto: number) => {
      const van = (i: number) => (cupon * (1 - (1 + i) ** -60)) / i + 1000 * (1 + i) ** -60 - monto;
      let [a, b] = [0.001, 0.01];
      for (let paso = 0; paso < 40 && van(b) !== van(a); paso++) [a, b] = [b, b - (van(b) * (b - a)) / (van(b) - van(a))];
      return ((1 + b) ** 12 - 1) * 100;
    };
    expect(r.periodos).toBe(60);
    expect(r.trea.pct).toBeCloseTo(secante(995), 8);
    expect(r.tcea.pct).toBeCloseTo(secante(982.5), 8);
    expect(Math.abs(r.trea.residuo)).toBeLessThan(1e-8);
    expect(Math.abs(r.tcea.residuo)).toBeLessThan(1e-8);
    expect(r.tcea.pct).toBeGreaterThan(r.trea.pct);
  });
});
