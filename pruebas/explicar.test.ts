import { describe, expect, it } from 'vitest';
import { COLUMNAS, EJEMPLO, explicar, resolver, type Caso, type Explicacion, type Indicador } from '../src/nucleo';

const evaluar = (cuenta: string): number =>
  new Function(`return ${cuenta.replace(/(?<=\d),(?=\d{3})/g, '').replace(/(\d+(\.\d+)?(e-?\d+)?)%/g, '($1/100)').replace(/−/g, '-').replace(/×/g, '*').replace(/\^/g, '**')}`)() as number;

const comprobarCuenta = (e: Explicacion, nombre: string) => {
  const esperado = e.unidad === '%' ? e.resultado / 100 : e.resultado;
  expect(Math.abs(evaluar(e.sustitucion) - esperado), `${nombre}: ${e.sustitucion}`).toBeLessThanOrEqual(1e-6 * Math.max(1, Math.abs(esperado)));
};

const corto: Caso = {
  ...EJEMPLO,
  plazo: { emision: '2026-01-15', vencimiento: '2031-01-15', pagosPorAnio: 2 },
  fechaValuacion: '2026-04-15',
  primaPct: 1,
  cupon: { tipo: 'nominal', pct: 6, capitalizacion: 'mensual' },
};

const indicadores: Indicador[] = [
  'teaCupon', 'teaMercado', 'tasaCuponPeriodo', 'tasaMercadoPeriodo', 'precio', 'dmac', 'dmod', 'convexidad',
  'pagaBonista', 'recibeEmisor', 'trea', 'tcea', 'fraccion', 'precioSucio', 'interesCorrido', 'precioLimpio',
];

describe('explicar', () => {
  const casos: [string, Caso][] = (['bullet', 'frances', 'aleman'] as const).flatMap((metodo) =>
    ([undefined, 'total', 'parcial'] as const).map((tipo): [string, Caso] => [
      `${metodo} ${tipo ?? 'sin gracia'}`,
      { ...corto, metodo, gracia: tipo && { periodos: 2, tipo } },
    ]),
  );

  it.each(casos)('cada cuenta da su resultado: %s', (_, caso) => {
    const r = resolver(caso);
    for (const fila of r.flujo) {
      for (const columna of COLUMNAS) {
        const e = explicar(r, { periodo: fila.periodo, columna });
        expect(e.resultado).toBe(fila[columna]);
        comprobarCuenta(e, `${columna} ${fila.periodo}`);
      }
    }
    for (const que of indicadores) comprobarCuenta(explicar(r, que), que);
  });

  it('también con tasa cupón cero', () => {
    const r = resolver({ ...corto, metodo: 'frances', cupon: { tipo: 'efectiva', pct: 0 } });
    for (const fila of r.flujo) for (const columna of COLUMNAS) comprobarCuenta(explicar(r, { periodo: fila.periodo, columna }), columna);
  });

  it('abrevia las sumas largas', () => {
    const r = resolver({ ...EJEMPLO, plazo: { anios: 30, pagosPorAnio: 12 } });
    expect(explicar(r, 'precio').sustitucion).toContain('…');
    expect(explicar(r, 'precio').sustitucion.length).toBeLessThan(200);
    expect(explicar(r, 'trea').detalle).toContain('Residuo');
  });

  it('dice qué no existe', () => {
    const r = resolver(EJEMPLO);
    expect(() => explicar(r, { periodo: 11, columna: 'cuota' })).toThrow('del 1 al 10');
    expect(() => explicar(r, 'precioSucio')).toThrow('fecha de valuación');
  });
});
