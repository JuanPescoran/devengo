/// <reference types="vite/client" />
import { describe, expect, it } from 'vitest';

const CODIGO = import.meta.glob<string>('../src/**/*.{ts,tsx}', { query: '?raw', import: 'default', eager: true });
const importes = (carpeta: string) =>
  Object.entries(CODIGO)
    .filter(([ruta]) => ruta.startsWith(`../src/${carpeta}`))
    .flatMap(([ruta, texto]) => [...texto.matchAll(/(?:from|import)\s*\(?\s*'([^']+)'/g)].map((m) => ({ ruta, trae: m[1]! })));

describe('cada parte se puede sacar sin las otras', () => {
  it('el cálculo no trae nada de afuera: ni pantalla, ni librerías', () => {
    const todos = importes('prestamo/');
    expect(todos.length).toBeGreaterThan(10);
    expect(todos.filter(({ trae }) => !trae.startsWith('./'))).toEqual([]);
  });

  it('el cálculo no toca la página ni internet', () => {
    const toca = Object.entries(CODIGO).filter(([ruta, texto]) => ruta.startsWith('../src/prestamo/') && /\b(document|window|fetch|localStorage|navigator)\b[.(]/.test(texto));
    expect(toca.map(([ruta]) => ruta)).toEqual([]);
  });

  it('las fichas en 3D no saben de préstamos', () => {
    const todos = importes('pantalla/fichas/');
    expect(todos.length).toBeGreaterThan(3);
    expect(todos.filter(({ trae }) => !trae.startsWith('./') && !/^three(\/|$)/.test(trae))).toEqual([]);
  });

  it('la pantalla entra al cálculo solo por su puerta', () => {
    const alCalculo = importes('pantalla/').filter(({ trae }) => trae.includes('prestamo'));
    expect(alCalculo.length).toBeGreaterThan(3);
    expect(alCalculo.filter(({ trae }) => trae !== '../prestamo')).toEqual([]);
  });
});
