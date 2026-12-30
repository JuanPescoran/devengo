import type { Caso } from './tipos';

export const EJEMPLO: Caso = {
  nominal: 1000,
  plazo: { anios: 5, pagosPorAnio: 2 },
  cupon: { tipo: 'efectiva', pct: 5 },
  mercado: { tipo: 'efectiva', pct: 6 },
  metodo: 'bullet',
  colocacionPct: 99,
  costos: [
    { nombre: 'Costos del emisor', pct: 0.75, paga: 'emisor' },
    { nombre: 'Costos del bonista', pct: 0.5, paga: 'bonista' },
  ],
};
