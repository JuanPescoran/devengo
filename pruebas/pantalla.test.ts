import { describe, expect, it } from 'vitest';
import { EJEMPLO, ErrorDeEntrada, resolver } from '../src/nucleo';
import { agrupar, disponer, MAX_PIEZAS } from '../src/pantalla/disposicion';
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

  it('avisa cuando agranda los cupones chicos', () => {
    expect(disponer(pesos, 310, 240).agrandadas).toBe(true);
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

describe('el formulario', () => {
  it('vuelve a armar el caso de ejemplo', () => {
    expect(resolver(aCaso(aCampos(EJEMPLO))).precio).toBe(resolver(EJEMPLO).precio);
  });

  it.each(['', '  ', '1,000', '1e3', 'mil'])('no calcula con el nominal «%s»', (nominal) => {
    expect(() => aCaso({ ...aCampos(EJEMPLO), nominal })).toThrow(ErrorDeEntrada);
  });

  it('dice qué dato falta', () => {
    expect(() => aCaso({ ...aCampos(EJEMPLO), graciaTipo: 'total' })).toThrow('Falta un dato: los periodos de gracia');
  });
});
