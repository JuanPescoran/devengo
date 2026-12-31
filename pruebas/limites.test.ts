/// <reference types="vite/client" />
import { expect, it } from 'vitest';

const CODIGO = Object.entries(import.meta.glob<string>('../src/pantalla/fichas/*.ts', { query: '?raw', import: 'default', eager: true }));

it('las fichas en 3D no saben de préstamos', () => {
  const importes = CODIGO.flatMap(([ruta, texto]) => [...texto.matchAll(/(?:from|import)\s*\(?\s*'([^']+)'/g)].map((m) => ({ ruta, trae: m[1]! })));
  expect(importes.length).toBeGreaterThan(3);
  expect(importes.filter(({ trae }) => !trae.startsWith('./') && !/^three(\/|$)/.test(trae))).toEqual([]);
});
