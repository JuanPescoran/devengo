/// <reference types="vite/client" />
import { centimos, leerCronograma, type Cronograma } from 'domino-calculo';

const TEXTOS = import.meta.glob<string>('./cronogramas/*.txt', { query: '?raw', import: 'default', eager: true });

export const textoDe = (nombre: string) => TEXTOS[`./cronogramas/${nombre}.txt`]!;
export const cronogramaDe = (nombre: string) => leerCronograma(textoDe(nombre));

/** Un crédito de cuota fija que cobra lo mismo cada mes. */
export function credito(monto: number, mensual: number, cuotas: number): Cronograma {
  const cuota = (monto * mensual) / (1 - (1 + mensual) ** -cuotas);
  let saldo = monto;
  return {
    debia: monto,
    totalConOtros: true,
    sinLeer: [],
    dudosas: [],
    cuotas: Array.from({ length: cuotas }, (_, i) => {
      const interes = centimos(saldo * mensual);
      const capital = i === cuotas - 1 ? saldo : centimos(cuota - interes);
      saldo = centimos(saldo - capital);
      return { n: i + 1, fecha: new Date(Date.UTC(2025, i + 1, 12)).toISOString().slice(0, 10), dias: 30, capital, interes, otros: [], saldo };
    }),
  };
}
