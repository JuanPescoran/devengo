import type { Columna, Explicacion, Indicador } from '../nucleo';

export const cifra = (x: number, decimales = 2) =>
  (Math.abs(x) < 5 * 10 ** -(decimales + 1) ? 0 : x).toLocaleString('en-US', {
    minimumFractionDigits: decimales,
    maximumFractionDigits: decimales,
  });

export function conUnidad(x: number, unidad: Explicacion['unidad']): string {
  if (unidad === '%') return `${cifra(x, 4)} %`;
  if (unidad === 'años' || unidad === 'años²') return `${cifra(x, 4)} ${unidad}`;
  return cifra(x, unidad === 'fracción' ? 6 : 4);
}

export const NOMBRES: Record<Columna, string> = {
  saldoInicial: 'Saldo inicial',
  interes: 'Interés',
  amortizacion: 'Amortización',
  cuota: 'Cuota',
  prima: 'Prima',
  saldoFinal: 'Saldo final',
  flujo: 'Flujo',
  valorPresente: 'Valor presente',
};

export const INDICADORES: Record<Indicador, string> = {
  precio: 'Precio hoy',
  dmac: 'Duración de Macaulay',
  dmod: 'Duración modificada',
  convexidad: 'Convexidad',
  trea: 'TREA del bonista',
  tcea: 'TCEA del emisor',
  pagaBonista: 'Paga el bonista',
  recibeEmisor: 'Recibe el emisor',
  teaCupon: 'TEA del cupón',
  teaMercado: 'TEA del mercado',
  tasaCuponPeriodo: 'Tasa cupón del periodo',
  tasaMercadoPeriodo: 'Tasa de mercado del periodo',
  fraccion: 'Fracción de periodo',
  precioSucio: 'Precio sucio',
  interesCorrido: 'Interés corrido',
  precioLimpio: 'Precio limpio',
};
