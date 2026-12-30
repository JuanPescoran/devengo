import type { Datos } from './entrada';
import type { Fila } from './tipos';

export interface Variante {
  sinCapitalizar?: boolean;
  amortizaSobreNominal?: boolean;
  desfase?: number;
}

export function cuotaFrancesa(principal: number, i: number, periodos: number): number {
  return i === 0 ? principal / periodos : (principal * i) / -Math.expm1(-periodos * Math.log1p(i));
}

function amortizacionFrancesa(principal: number, i: number, periodos: number, j: number): number {
  if (i === 0) return principal / periodos;
  const tasa = Math.log1p(i);
  return (principal * i * Math.exp((j - 1 - periodos) * tasa)) / -Math.expm1(-periodos * tasa);
}

export function construirFlujo(d: Datos, i: number, k: number, variante: Variante = {}): Fila[] {
  const filas: Fila[] = [];
  const restantes = d.n - d.g;
  let saldo = d.nominal;
  let principal = d.nominal;
  for (let t = 1; t <= d.n; t++) {
    const saldoInicial = saldo;
    const interes = saldoInicial * i;
    let amortizacion = 0;
    let cuota = interes;
    if (t <= d.g) {
      if (d.graciaTotal) {
        cuota = 0;
        if (!variante.sinCapitalizar) saldo += interes;
      }
      if (!variante.amortizaSobreNominal) principal = saldo;
    } else {
      const j = t - d.g;
      if (d.metodo === 'aleman') amortizacion = principal / restantes;
      if (d.metodo === 'bullet' && j === restantes) amortizacion = principal;
      if (d.metodo === 'frances') {
        amortizacion = variante.amortizaSobreNominal
          ? cuotaFrancesa(principal, i, restantes) - interes
          : amortizacionFrancesa(principal, i, restantes, j);
      }
      if (t === d.n && !variante.amortizaSobreNominal) amortizacion = saldoInicial;
      cuota = interes + amortizacion;
      saldo = saldoInicial - amortizacion;
    }
    const prima = t === d.n ? (d.nominal * d.primaPct) / 100 : 0;
    const flujo = cuota + prima;
    filas.push({
      periodo: t,
      fecha: d.fechas?.[t],
      saldoInicial,
      interes,
      amortizacion,
      cuota,
      prima,
      saldoFinal: saldo,
      flujo,
      valorPresente: flujo / (1 + k) ** (t + (variante.desfase ?? 0)),
    });
  }
  return filas;
}
