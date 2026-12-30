import { delPeriodo, normalizar, type Datos } from './entrada';
import { ErrorDeEntrada } from './errores';
import { dias, leerFecha } from './fechas';
import { construirFlujo } from './flujo';
import { conMiles } from './nombres';
import { tir } from './tir';
import type { Caso, Fila, Resultado, Valuacion } from './tipos';

function valuar(d: Datos, flujo: Fila[], k: number, fecha: string): Valuacion {
  leerFecha(fecha, 'fechaValuacion');
  const fechas = d.fechas;
  if (!fechas) {
    throw new ErrorDeEntrada('fechaValuacion', 'Para valuar en una fecha, indica el plazo con las fechas de emisión y vencimiento, no en años.');
  }
  const emision = fechas[0]!;
  const vencimiento = fechas[d.n]!;
  if (fecha < emision || fecha >= vencimiento) {
    throw new ErrorDeEntrada('fechaValuacion', `La fecha de valuación tiene que ir desde ${emision} hasta antes de ${vencimiento}.`);
  }
  const periodo = fechas.findIndex((pago) => pago > fecha);
  const anterior = fechas[periodo - 1]!;
  const diasTranscurridos = dias(anterior, fecha, d.base);
  const diasPeriodo = dias(anterior, fechas[periodo]!, d.base);
  const fraccion = diasTranscurridos / diasPeriodo;
  const precioSucio = flujo.slice(periodo - 1).reduce((s, fila) => s + fila.flujo / (1 + k) ** (fila.periodo - periodo + 1 - fraccion), 0);
  const actual = flujo[periodo - 1]!;
  const interesCorrido = (actual.cuota - actual.amortizacion) * fraccion;
  return {
    fecha,
    periodo,
    diasTranscurridos,
    diasPeriodo,
    fraccion,
    precioSucio,
    interesCorrido,
    precioLimpio: precioSucio - interesCorrido,
  };
}

/** Calcula flujo, precio, duración, convexidad, TREA y TCEA de un bono. No modifica el caso. */
export function resolver(caso: Caso): Resultado {
  const d = normalizar(caso);
  const i = delPeriodo(d.teaCupon, d.f);
  const k = delPeriodo(d.teaMercado, d.f);
  const flujo = construirFlujo(d, i, k);
  if (flujo.some((fila) => !(fila.saldoFinal <= 1e15 && fila.cuota <= 1e15))) {
    throw new ErrorDeEntrada('cupon.pct', 'El saldo crece más de lo que se puede calcular. Baja la tasa cupón, la gracia o el plazo.');
  }
  const precio = flujo.reduce((s, fila) => s + fila.valorPresente, 0);
  if (!(precio > 0)) {
    throw new ErrorDeEntrada('mercado.pct', 'Con esa tasa de mercado el precio es cero para la computadora. Baja la tasa o el plazo.');
  }
  const dmac = flujo.reduce((s, fila) => s + fila.periodo * fila.valorPresente, 0) / precio / d.f;
  const convexidad =
    flujo.reduce((s, fila) => s + fila.periodo * (fila.periodo + 1) * fila.valorPresente, 0) / (precio * (1 + k) ** 2 * d.f ** 2);
  const colocacionPct = caso.colocacionPct ?? (precio / d.nominal) * 100;
  const pagaBonista = (d.nominal * (colocacionPct + d.costosBonistaPct)) / 100;
  const recibeEmisor = (d.nominal * (colocacionPct - d.costosEmisorPct)) / 100;
  if (!(recibeEmisor > 0)) {
    throw new ErrorDeEntrada(
      'costos',
      `Los costos del emisor (${Number(d.costosEmisorPct.toPrecision(10))} %) igualan o superan la colocación (${conMiles(String(Number(colocacionPct.toPrecision(10))))} %): el emisor no recibe nada. Baja los costos.`,
    );
  }
  const pagos = flujo.map((fila) => fila.flujo);
  return {
    caso,
    periodos: d.n,
    pagosPorAnio: d.f,
    teaCuponPct: d.teaCupon * 100,
    teaMercadoPct: d.teaMercado * 100,
    tasaCuponPeriodoPct: i * 100,
    tasaMercadoPeriodoPct: k * 100,
    flujo,
    precio,
    precioPct: (precio / d.nominal) * 100,
    dmac,
    dmod: dmac / (1 + k),
    convexidad,
    colocacionPct,
    pagaBonista,
    recibeEmisor,
    trea: tir(pagos, pagaBonista, d.f, 'colocacionPct'),
    tcea: tir(pagos, recibeEmisor, d.f, 'costos'),
    valuacion: caso.fechaValuacion === undefined ? undefined : valuar(d, flujo, k, caso.fechaValuacion),
  };
}
