import * as fc from 'fast-check';
import { describe, it, expect } from 'vitest';
import { resolver, type Caso } from '../src/nucleo';
import { van } from '../src/nucleo/tir';

const efectiva = (pct: number) => ({ tipo: 'efectiva', pct }) as const;

const arbitrario = fc
  .record({
    nominal: fc.double({ min: 100, max: 1e6, noNaN: true }),
    anios: fc.integer({ min: 1, max: 30 }),
    pagosPorAnio: fc.constantFrom(1, 2, 3, 4, 6, 12),
    cupon: fc.double({ min: 0, max: 40, noNaN: true }),
    mercado: fc.double({ min: 0, max: 40, noNaN: true }),
    metodo: fc.constantFrom('bullet', 'frances', 'aleman' as const),
    gracia: fc.nat(50),
    tipo: fc.constantFrom('total', 'parcial' as const),
    prima: fc.double({ min: 0, max: 5, noNaN: true }),
  })
  .map(
    (x): Caso => ({
      nominal: x.nominal,
      plazo: { anios: x.anios, pagosPorAnio: x.pagosPorAnio },
      cupon: efectiva(x.cupon),
      mercado: efectiva(x.mercado),
      metodo: x.metodo as Caso['metodo'],
      gracia: { periodos: x.gracia % (x.anios * x.pagosPorAnio), tipo: x.tipo },
      primaPct: x.prima,
    }),
  );

const cerca = (a: number, b: number, relativo = 1e-8) => expect(Math.abs(a - b)).toBeLessThanOrEqual(relativo * Math.max(1, Math.abs(b)));

describe('propiedades', () => {
  it('el saldo termina en 0 y se amortiza el principal capitalizado', () => {
    fc.assert(
      fc.property(arbitrario, (caso) => {
        const r = resolver(caso);
        const principal = r.flujo[caso.gracia!.periodos]!.saldoInicial;
        cerca(r.flujo.at(-1)!.saldoFinal, 0);
        cerca(r.flujo.reduce((s, f) => s + f.amortizacion, 0), principal);
        for (const fila of r.flujo) expect(fila.saldoFinal).toBeGreaterThanOrEqual(-principal * 1e-9);
      }),
    );
  });

  it('con cupón igual a mercado y sin prima el precio es el nominal', () => {
    fc.assert(
      fc.property(arbitrario, (caso) => {
        cerca(resolver({ ...caso, mercado: caso.cupon, primaPct: 0 }).precio, caso.nominal);
      }),
    );
  });

  it('el precio baja si sube el mercado', () => {
    fc.assert(
      fc.property(arbitrario, (caso) => {
        const alto = efectiva(caso.mercado.pct + 0.5);
        expect(resolver({ ...caso, mercado: alto }).precio).toBeLessThan(resolver(caso).precio);
      }),
    );
  });

  it('la duración modificada y la convexidad coinciden con las derivadas numéricas', () => {
    fc.assert(
      fc.property(arbitrario, (caso) => {
        const r = resolver(caso);
        const f = r.pagosPorAnio;
        const k = r.tasaMercadoPeriodoPct / 100;
        const pagos = r.flujo.map((x) => x.flujo);
        const precio = (j: number) => van(pagos, k + j / f);
        const h = 1e-4;
        cerca(-(precio(h) - precio(-h)) / (2 * h * r.precio), r.dmod, 1e-4);
        cerca((precio(h) - 2 * precio(0) + precio(-h)) / (h * h * r.precio), r.convexidad, 1e-3);
      }),
    );
  });

  it('el VAN a la TREA y a la TCEA halladas es 0', () => {
    fc.assert(
      fc.property(arbitrario, fc.double({ min: 50, max: 150, noNaN: true }), fc.double({ min: 0, max: 3, noNaN: true }), (caso, colocacion, costo) => {
        const r = resolver({ ...caso, colocacionPct: colocacion, costos: [{ nombre: 'c', pct: costo, paga: 'emisor' }] });
        const pagos = r.flujo.map((x) => x.flujo);
        cerca(van(pagos, r.trea.tasaPeriodoPct / 100), r.pagaBonista);
        cerca(van(pagos, r.tcea.tasaPeriodoPct / 100), r.recibeEmisor);
      }),
    );
  });
});
