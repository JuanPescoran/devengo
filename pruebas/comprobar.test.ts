import { describe, expect, it } from 'vitest';
import { comprobar, EJEMPLO, leerColumna, resolver, type Caso, type Columna } from '../src/nucleo';

const columna = (caso: Caso, cual: Columna) => resolver(caso).flujo.map((f) => Math.round(f[cual] * 100) / 100);
const codigos = (caso: Caso, cual: Columna, valores: number[]) => comprobar(caso, cual, valores).errores.map((e) => e.codigo);
const conGracia: Caso = { ...EJEMPLO, metodo: 'aleman', gracia: { periodos: 2, tipo: 'total' } };
const nominal: Caso = { ...EJEMPLO, cupon: { tipo: 'nominal', pct: 12, capitalizacion: 'mensual' } };

describe('comprobar', () => {
  it('una columna correcta redondeada a céntimos coincide', () => {
    const c = comprobar(EJEMPLO, 'interes', columna(EJEMPLO, 'interes'));
    expect(c.desvio).toBeNull();
    expect(c.mensaje).toContain('Los 10 periodos coinciden');
  });

  it('avisa cuando solo pegaron una parte', () => {
    expect(comprobar(EJEMPLO, 'interes', columna(EJEMPLO, 'interes').slice(0, 3)).mensaje).toContain('no se revisaron los otros 7');
  });

  it('dividir la efectiva entre f', () => {
    const c = comprobar(EJEMPLO, 'interes', Array(10).fill(25));
    expect(c.desvio).toMatchObject({ periodo: 1, tuyo: 25 });
    expect(c.desvio!.diferencia).toBeCloseTo(25 - 24.695, 3);
    expect(c.errores.map((e) => e.codigo)).toEqual(['efectiva-entre-f']);
    expect(c.mensaje).toContain('tasa cupón');
  });

  it('tratar la nominal como efectiva', () => {
    const valor = 1000 * (Math.sqrt(1.12) - 1);
    expect(codigos(nominal, 'interes', Array(10).fill(valor))).toEqual(['nominal-como-efectiva']);
  });

  it('capitalización equivocada, y dice cuál usó', () => {
    const valor = 1000 * (Math.sqrt((1 + 0.12 / 4) ** 4) - 1);
    const c = comprobar(nominal, 'interes', Array(10).fill(valor));
    expect(c.errores.map((e) => e.codigo)).toEqual(['capitalizacion-equivocada']);
    expect(c.mensaje).toContain('trimestral en vez de mensual');
  });

  it('no capitalizar la gracia total', () => {
    const suya = columna({ ...conGracia, gracia: { periodos: 2, tipo: 'parcial' } }, 'interes');
    expect(codigos(conGracia, 'interes', suya)).toContain('gracia-sin-capitalizar');
  });

  it('amortiza sobre el nominal', () => {
    let saldo = columna(conGracia, 'saldoFinal')[1]!;
    const suya = [0, 0, ...Array(8).fill(0)].map((_, t) => (t < 2 ? columna(conGracia, 'saldoFinal')[t]! : (saldo -= 125)));
    expect(codigos(conGracia, 'saldoFinal', suya)).toEqual(['amortiza-sobre-nominal']);
  });

  it('si dos errores dan la misma columna, nombra los dos y no elige', () => {
    const c = comprobar(conGracia, 'amortizacion', [0, 0, ...Array(8).fill(125)]);
    expect(c.errores.map((e) => e.codigo)).toEqual(['gracia-sin-capitalizar', 'amortiza-sobre-nominal']);
    expect(c.mensaje).toContain('no se puede saber cuál');
  });

  it.each([-1, 1])('descuenta un periodo corrido (%i)', (desfase) => {
    const r = resolver(EJEMPLO);
    const suya = r.flujo.map((f) => f.flujo / 1.06 ** ((f.periodo + desfase) / 2));
    const c = comprobar(EJEMPLO, 'valorPresente', suya);
    expect(c.errores.map((e) => e.codigo)).toEqual(['descuento-corrido']);
    expect(c.mensaje).toContain(desfase < 0 ? 't − 1' : 't + 1');
  });

  it('si ningún error calza, lo dice', () => {
    const c = comprobar(EJEMPLO, 'interes', [24.7, 24.7, 99]);
    expect(c.desvio!.periodo).toBe(3);
    expect(c.errores).toEqual([]);
    expect(c.mensaje).toContain('no se adivina');
  });

  it('avisa si la columna empieza en la fila 0', () => {
    const c = comprobar(conGracia, 'saldoFinal', [1000, ...columna(conGracia, 'saldoFinal').slice(0, 5)]);
    expect(c.mensaje).toContain('fila 0');
    expect(c.errores).toEqual([]);
  });

  it('acepta el signo negativo de PAGO y lo avisa', () => {
    const caso: Caso = { ...EJEMPLO, metodo: 'frances' };
    const c = comprobar(caso, 'cuota', columna(caso, 'cuota').map((v) => -v));
    expect(c.desvio).toBeNull();
    expect(c.sinSigno).toBe(true);
  });

  it('respeta la tolerancia', () => {
    expect(comprobar(EJEMPLO, 'interes', [25], 0.5).desvio).toBeNull();
    expect(() => comprobar(EJEMPLO, 'interes', [25], -1)).toThrow('tolerancia');
  });

  it('rechaza listas que no son del bono', () => {
    expect(() => comprobar(EJEMPLO, 'interes', [])).toThrow('No hay valores');
    expect(() => comprobar(EJEMPLO, 'interes', Array(11).fill(1))).toThrow('fila 0');
    expect(() => comprobar(EJEMPLO, 'interes', [Number.NaN])).toThrow('periodo 1');
  });
});

describe('leerColumna', () => {
  it('lee lo que copia Excel', () => {
    expect(leerColumna('S/ 1,234.50\r\n(24.70)\r\n -   \r\n0\r\nS/  -\r\n1 000\r\n-S/ 5\r\n\r\n')).toEqual([1234.5, -24.7, 0, 0, 0, 1000, -5]);
  });

  it.each([
    ['', 'No pegaste nada'],
    ['Interés\n24.7', 'Fila 1'],
    ['24.7\n\n24.7', 'Fila 2: está vacía'],
    ['24,70', 'punto decimal'],
    ['1\t2', 'más de una columna'],
    ['5%', 'no es un número'],
    ['12 34', 'no es un número'],
    ['0,500', 'punto decimal'],
  ])('rechaza «%s»', (texto, mensaje) => {
    expect(() => leerColumna(texto)).toThrow(mensaje);
  });
});

describe('fila 0', () => {
  const frances: Caso = { ...EJEMPLO, metodo: 'frances' };
  it.each<[string, Caso, Columna, number[]]>([
    ['flujo sin el principal', EJEMPLO, 'flujo', Array(10).fill(24.7)],
    ['sin la prima', { ...EJEMPLO, primaPct: 1 }, 'prima', Array(10).fill(0)],
    ['sin amortizar', EJEMPLO, 'saldoFinal', Array(10).fill(1000)],
    ['solo la celda 1 mal', EJEMPLO, 'interes', [25, ...Array(9).fill(24.7)]],
    ['cuota inventada en la celda 1', frances, 'cuota', [999, ...Array(9).fill(114.08)]],
  ])('no la diagnostica: %s', (_, caso, cual, valores) => {
    expect(comprobar(caso, cual, valores).mensaje).not.toContain('fila 0');
  });

  it('la reconoce aunque el desvío empiece después de la gracia', () => {
    const c = comprobar(conGracia, 'amortizacion', [0, ...columna(conGracia, 'amortizacion').slice(0, 9)]);
    expect(c.desvio!.periodo).toBe(3);
    expect(c.mensaje).toContain('fila 0');
  });
});
