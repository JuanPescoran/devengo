import { describe, expect, it } from 'vitest';
import { comprobar, EJEMPLO, leerColumna, resolver, type Caso } from '../src/nucleo';
import { titular } from '../src/pantalla/veredicto';

const intereses = (caso: Caso) => resolver(caso).flujo.map((f) => f.interes.toFixed(2)).join('\n');

describe('cómo se titula la comparación', () => {
  it('un desvío dice el periodo', () => {
    const c = comprobar(EJEMPLO, 'interes', leerColumna('25.00\n25.00'));
    expect(titular(c)).toEqual({ titulo: 'Periodo 1: aquí se torció', tono: 'mal' });
  });

  it('un error que cabe en el margen no se llama «sin desvíos»', () => {
    const trimestral = { ...EJEMPLO, nominal: 100, plazo: { anios: 5, pagosPorAnio: 4 }, cupon: { tipo: 'efectiva' as const, pct: 3 } };
    const c = comprobar(trimestral, 'interes', leerColumna('0.75\n0.75'));
    expect(c.desvio).toBeNull();
    expect(c.errores.length).toBeGreaterThan(0);
    expect(titular(c).tono).toBe('ojo');
    expect(titular(c).titulo).not.toMatch(/sin desvíos/i);
  });

  it('una columna correcta, completa o parcial', () => {
    expect(titular(comprobar(EJEMPLO, 'interes', leerColumna(intereses(EJEMPLO)))).titulo).toBe('Sin desvíos');
    expect(titular(comprobar(EJEMPLO, 'interes', leerColumna('24.70'))).titulo).toBe('Sin desvíos en lo que pegaste');
  });
});
