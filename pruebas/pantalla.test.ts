import { describe, expect, it } from 'vitest';
import { EJEMPLO, ErrorDeEntrada, resolver } from '../src/nucleo';
import { agrupar, disponer, MAX_PIEZAS, periodosCortos } from '../src/pantalla/disposicion';
import { aCampos, aCaso } from '../src/pantalla/formulario';

describe('la lámina', () => {
  const pesos = resolver(EJEMPLO).flujo.map((f) => f.flujo);

  it('entra en el ancho y el alto de un celular, sin piezas encimadas', () => {
    const { piezas, alto } = disponer(pesos, 310, 240);
    expect(alto).toBeLessThanOrEqual(240);
    for (const [i, a] of piezas.entries()) {
      expect(a.x).toBeGreaterThanOrEqual(0);
      expect(a.x + a.celda).toBeLessThanOrEqual(310.001);
      for (const b of piezas.slice(i + 1)) {
        const separadas = a.x + a.celda <= b.x || b.x + b.celda <= a.x || a.y + a.celda <= b.y || b.y + b.celda <= a.y;
        expect(separadas).toBe(true);
      }
    }
  });

  it('da a cada cupón un área proporcional a lo que paga cuando no hay que agrandarlo', () => {
    const { piezas, agrandadas } = disponer([100, 400], 600, 400);
    expect(agrandadas).toBe(false);
    expect(piezas[1]!.lado / piezas[0]!.lado).toBeCloseTo(2, 6);
  });

  it('en un celular deja sitio para imprimir dentro del cupón grande', () => {
    expect(disponer(pesos, 310, 216).piezas.at(-1)!.lado).toBeGreaterThanOrEqual(150);
  });

  it('avisa cuando agranda los cupones chicos', () => {
    expect(disponer([1, 400], 310, 240).agrandadas).toBe(true);
  });

  it('junta periodos cuando son demasiados y no pierde ningún sol', () => {
    const filas = resolver({ ...EJEMPLO, plazo: { anios: 100, pagosPorAnio: 12 } }).flujo;
    const grupos = agrupar(filas);
    expect(grupos.length).toBeLessThanOrEqual(MAX_PIEZAS);
    expect(grupos.at(-1)!.hasta).toBe(1200);
    const total = (xs: number[]) => xs.reduce((s, x) => s + x, 0);
    expect(total(grupos.map((g) => g.flujo))).toBeCloseTo(total(filas.map((f) => f.flujo)), 6);
  });
});

describe('lo que dice cada cupón impreso', () => {
  it('separa cupón, principal y prima, y juntos son lo que paga', () => {
    const ultimo = agrupar(resolver({ ...EJEMPLO, primaPct: 2 }).flujo).at(-1)!;
    expect(ultimo.principal).toBe(1000);
    expect(ultimo.prima).toBe(20);
    expect(ultimo.interes + ultimo.principal + ultimo.prima).toBeCloseTo(ultimo.flujo, 9);
  });

  it('en gracia total no hay cupón que cobrar', () => {
    const [primero] = agrupar(resolver({ ...EJEMPLO, gracia: { periodos: 2, tipo: 'total' } }).flujo);
    expect(primero!.interes).toBe(0);
    expect(primero!.flujo).toBe(0);
  });

  it('la tabla corta muestra los primeros y el último', () => {
    expect(periodosCortos(10)).toEqual([1, 2, 3, 10]);
    expect(periodosCortos(2)).toEqual([1, 2]);
  });
});

describe('el formulario', () => {
  it('vuelve a armar el caso de ejemplo', () => {
    expect(resolver(aCaso(aCampos(EJEMPLO))).precio).toBe(resolver(EJEMPLO).precio);
  });

  it.each(['', '  ', '1,5', '10,00', '1e3', 'mil'])('no calcula con el nominal «%s»', (nominal) => {
    expect(() => aCaso({ ...aCampos(EJEMPLO), nominal })).toThrow(ErrorDeEntrada);
  });

  it('lee y escribe el nominal con coma de miles', () => {
    expect(aCampos(EJEMPLO).nominal).toBe('1,000');
    expect(aCaso({ ...aCampos(EJEMPLO), nominal: '12,500.50' }).nominal).toBe(12500.5);
  });

  it('dice qué dato falta', () => {
    expect(() => aCaso({ ...aCampos(EJEMPLO), graciaTipo: 'total' })).toThrow('Falta un dato: los periodos de gracia');
  });
});
