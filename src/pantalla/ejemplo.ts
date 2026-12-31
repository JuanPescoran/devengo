import { centimos, comprobarPago, hallarTasa, montoPara, recalcular, totalDe, type Cronograma, type Cuota, type Pago } from 'domino-calculo';

const [PRESTAMO, CUOTAS, TEA, SEGURO] = [8000, 36, 0.1594, 0.003];
export const FECHA = '2026-12-22';
/** Lo que llegó al capital en el caso de Tacna: S/ 16,582.39 de S/ 35,383.59. */
const LLEGO_AL_CAPITAL = 16582.39 / 35383.59;
const POR_DEFECTO = 20;

function armar(): Cronograma {
  const fechaDe = (k: number) => new Date(Date.UTC(2026, 6 + k, 10)).toISOString().slice(0, 10);
  const correr = (cuota: number) => {
    let [saldo, previa] = [PRESTAMO, fechaDe(-1)];
    return Array.from({ length: CUOTAS }, (_, i): Cuota => {
      const fecha = fechaDe(i);
      const dias = (Date.parse(fecha) - Date.parse(previa)) / 86_400_000;
      const [interes, seguro] = [centimos(saldo * ((1 + TEA) ** (dias / 360) - 1)), centimos(saldo * SEGURO)];
      const capital = i === CUOTAS - 1 ? saldo : centimos(cuota - interes - seguro);
      saldo = centimos(saldo - capital);
      previa = fecha;
      return { n: i + 1, fecha, dias, capital, interes, otros: [seguro], saldo };
    });
  };
  let [baja, alta] = [0, PRESTAMO];
  for (let paso = 0; paso < 40; paso++) {
    const media = (baja + alta) / 2;
    if (totalDe(correr(media).at(-1)!) > media) baja = media;
    else alta = media;
  }
  return { cuotas: correr(centimos(alta)), debia: PRESTAMO, totalConOtros: true, sinLeer: [], dudosas: [] };
}

export const antes = armar();
const tasa = hallarTasa(antes);
export const pendientes = antes.cuotas.filter((c) => c.fecha > FECHA);
export const N = pendientes.length;
const debia = pendientes[0]!.saldo + pendientes[0]!.capital;
const pagoDe = (monto: number): Pago => ({ fecha: FECHA, monto, eleccion: 'plazo' });
const sumar = (cuotas: Cuota[]) => centimos(cuotas.reduce((t, c) => t + totalDe(c), 0));
/** Intereses y seguros que faltan pagar si no se adelanta nada. */
export const DEL_BANCO = centimos(sumar(pendientes) - debia);
/** Qué parte de cada cuota se queda el banco, de 0 a 1. */
const porteDe = (cuotas: Cuota[]) => cuotas.map((c) => 1 - c.capital / totalDe(c));
export const PORTE = porteDe(pendientes);
export const meses = pendientes.map((c) => Number(c.fecha.slice(5, 7)));

export interface Plan {
  monto: number;
  quedan: number;
  fin: string | null;
  ahorro: number;
  esAdelanto: boolean;
  porte: number[];
}

/** Cuánto cuesta y cuánto ahorra terminar en esa cuota, redondeado a 10 soles hacia arriba. */
export function planear(quedan: number): Plan {
  const exacto = montoPara(antes, tasa, FECHA, quedan);
  if (quedan <= 0) return { monto: exacto, quedan: 0, fin: null, ahorro: centimos(sumar(pendientes) - exacto), esAdelanto: false, porte: [] };
  const monto = Math.ceil(exacto / 10) * 10;
  const { esperado, reparto } = comprobarPago(antes, pagoDe(monto));
  return { monto, quedan: esperado.cuotas.length, fin: esperado.cuotas.at(-1)!.fecha, ahorro: centimos(sumar(pendientes) - esperado.total - monto), esAdelanto: reparto.esAdelanto, porte: porteDe(esperado.cuotas) };
}

/** El mismo pago si el banco manda al capital la misma parte que en el caso de Tacna. */
export function malAplicado(quedan: number | null) {
  const plan = planear(quedan === null || quedan < 1 ? POR_DEFECTO : quedan);
  const { reparto } = comprobarPago(antes, pagoDe(plan.monto));
  const cuotas = recalcular(antes, tasa, { fecha: FECHA, debe: centimos(reparto.debia - reparto.capital * LLEGO_AL_CAPITAL), pendientes: reparto.pendientes }, 'plazo');
  const { deMas } = comprobarPago(antes, pagoDe(plan.monto), { ...antes, debia: cuotas[0]!.saldo + cuotas[0]!.capital, cuotas });
  return { plan, cuotas, deMas };
}

const monto = (x: number) => x.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const fila = (c: Cuota) => [c.n, c.fecha.split('-').reverse().join('/'), monto(c.capital), monto(c.interes), monto(c.otros[0]!), monto(totalDe(c)), monto(c.saldo)].join('\t');
const texto = (cuotas: Cuota[]) => ['N°\tFecha\tCapital\tInterés\tSeguro\tCuota\tSaldo', ...cuotas.map(fila)].join('\n');

/** Datos inventados para probar el formulario sin tener un préstamo a mano. */
export function deMuestra() {
  const { plan, cuotas } = malAplicado(POR_DEFECTO);
  return { antes: texto(antes.cuotas), nuevo: texto(cuotas), fecha: FECHA, monto: monto(plan.monto) };
}
