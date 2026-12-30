import { conMiles, nombreDe } from './nombres';
import { ErrorDeEntrada } from './errores';
import type { Rendimiento } from './tipos';

export function van(flujos: number[], r: number): number {
  const tasa = Math.log1p(r);
  return flujos.reduce((suma, flujo, i) => (flujo === 0 ? suma : suma + flujo * Math.exp(-(i + 1) * tasa)), 0);
}

/**
 * Tasa por periodo que iguala `monto` (en el periodo 0) con el valor presente de `flujos`,
 * por bisección sobre un intervalo con cambio de signo comprobado.
 */
export function tir(flujos: number[], monto: number, pagosPorAnio: number, campo = 'monto'): Rendimiento {
  const diferencia = (r: number) => van(flujos, r) - monto;
  let bajo = 0;
  let alto = 0;
  if (diferencia(0) > 0) {
    alto = 1;
    while (diferencia(alto) > 0 && alto < 1e9) alto *= 2;
  } else if (diferencia(0) < 0) {
    bajo = -0.5;
    for (let paso = 0; diferencia(bajo) < 0 && paso < 50; paso++) bajo = (bajo - 1) / 2;
  }
  if (!(diferencia(bajo) >= 0 && diferencia(alto) <= 0)) {
    throw new ErrorDeEntrada(
      campo,
      `No existe una tasa que iguale ${conMiles(String(Number(monto.toPrecision(10))))} hoy con los pagos del bono: no hay cambio de signo. Revisa ${nombreDe(campo)}: el monto inicial tiene que ser positivo.`,
    );
  }
  for (;;) {
    const medio = (bajo + alto) / 2;
    if (medio <= bajo || medio >= alto) break;
    if (diferencia(medio) > 0) bajo = medio;
    else alto = medio;
  }
  const hallada = Math.abs(diferencia(bajo)) < Math.abs(diferencia(alto)) ? bajo : alto;
  const r = Math.abs(hallada) < 1e-12 ? 0 : hallada;
  const anual = Math.expm1(pagosPorAnio * Math.log1p(r));
  if (!Number.isFinite(anual) || anual > 1e4) {
    throw new ErrorDeEntrada(campo, `La tasa anual pasa de 1,000,000 %. Revisa ${nombreDe(campo)}: el monto inicial es demasiado chico para esos pagos.`);
  }
  return { pct: anual * 100, tasaPeriodoPct: r * 100, residuo: diferencia(r) };
}
