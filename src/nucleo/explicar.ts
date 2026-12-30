import { capitalizacionesPorAnio } from './entrada';
import { ErrorDeEntrada } from './errores';
import { conMiles } from './nombres';
import { COLUMNAS, type Columna, type Fila, type Resultado, type Tasa } from './tipos';

export type Indicador =
  | 'teaCupon'
  | 'teaMercado'
  | 'tasaCuponPeriodo'
  | 'tasaMercadoPeriodo'
  | 'precio'
  | 'dmac'
  | 'dmod'
  | 'convexidad'
  | 'pagaBonista'
  | 'recibeEmisor'
  | 'trea'
  | 'tcea'
  | 'fraccion'
  | 'precioSucio'
  | 'interesCorrido'
  | 'precioLimpio';

export type Que = Indicador | { periodo: number; columna: Columna };

export interface Explicacion {
  formula: string;
  sustitucion: string;
  resultado: number;
  unidad: 'moneda' | '%' | 'años' | 'años²' | 'fracción';
  detalle?: string;
}

const num = (x: number): string => {
  const texto = conMiles(String(Math.abs(x) < 1e-9 ? 0 : Number(x.toPrecision(10))));
  return texto.startsWith('-') ? `(−${texto.slice(1)})` : texto;
};

const pct = (x: number) => `${num(x)}%`;

const terminos = <T>(lista: T[], escribir: (x: T) => string): string =>
  lista.length <= 12
    ? lista.map(escribir).join(' + ')
    : [...lista.slice(0, 3).map(escribir), '…', escribir(lista[lista.length - 1]!)].join(' + ');

function explicarTea(tasa: Tasa, resultado: number, base: 360 | 365): Explicacion {
  if (tasa.tipo === 'efectiva') {
    return { formula: 'TEA = tasa efectiva anual dada', sustitucion: pct(tasa.pct), resultado, unidad: '%' };
  }
  const m = capitalizacionesPorAnio(tasa.capitalizacion, base);
  return { formula: 'TEA = (1 + j / m)^m − 1', sustitucion: `(1 + ${pct(tasa.pct)} / ${m})^${m} − 1`, resultado, unidad: '%' };
}

function explicarCelda(r: Resultado, fila: Fila, columna: Columna): Explicacion {
  const { caso, periodos: n } = r;
  const t = fila.periodo;
  const g = caso.gracia?.periodos ?? 0;
  const enGracia = t <= g;
  const total = enGracia && caso.gracia?.tipo === 'total';
  const m = n - g;
  const principal = r.flujo[g]!.saldoInicial;
  const i = r.tasaCuponPeriodoPct;
  const paso = (formula: string, sustitucion: string): Explicacion => ({ formula, sustitucion, resultado: fila[columna], unidad: 'moneda' });
  const cero = (motivo: string) => paso(motivo, '0');
  switch (columna) {
    case 'saldoInicial':
      return t === 1
        ? paso('saldo inicial = valor nominal', num(caso.nominal))
        : paso('saldo inicial = saldo final del periodo anterior', num(r.flujo[t - 2]!.saldoFinal));
    case 'interes':
      return paso('interés = saldo inicial × tasa cupón del periodo', `${num(fila.saldoInicial)} × ${pct(i)}`);
    case 'amortizacion':
      if (enGracia) return cero('en la gracia no se amortiza');
      if (caso.metodo === 'aleman') {
        return paso('amortización = saldo al terminar la gracia / periodos que amortizan', `${num(principal)} / ${m}`);
      }
      if (caso.metodo === 'frances') return paso('amortización = cuota − interés', `${num(fila.cuota)} − ${num(fila.interes)}`);
      return t === n ? paso('bullet: se amortiza todo el saldo al final', num(fila.saldoInicial)) : cero('bullet: se amortiza solo al final');
    case 'cuota':
      if (total) return cero('gracia total: no se paga nada');
      if (enGracia) return paso('gracia parcial: cuota = interés', num(fila.interes));
      if (caso.metodo === 'frances') {
        return i === 0
          ? paso('cuota = saldo / periodos (la tasa es 0)', `${num(principal)} / ${m}`)
          : paso('cuota = saldo × i / (1 − (1 + i)^(−periodos que amortizan))', `${num(principal)} × ${pct(i)} / (1 − (1 + ${pct(i)})^(−${m}))`);
      }
      return paso('cuota = interés + amortización', `${num(fila.interes)} + ${num(fila.amortizacion)}`);
    case 'prima':
      return t === n
        ? paso('prima = nominal × prima al vencimiento', `${num(caso.nominal)} × ${pct(caso.primaPct ?? 0)}`)
        : cero('la prima se paga solo en el último periodo');
    case 'saldoFinal':
      return total
        ? paso('gracia total: saldo final = saldo inicial + interés', `${num(fila.saldoInicial)} + ${num(fila.interes)}`)
        : paso('saldo final = saldo inicial − amortización', `${num(fila.saldoInicial)} − ${num(fila.amortizacion)}`);
    case 'flujo':
      return paso('flujo = cuota + prima', `${num(fila.cuota)} + ${num(fila.prima)}`);
    case 'valorPresente':
      return paso(
        'valor presente = flujo / (1 + tasa de mercado del periodo)^t',
        `${num(fila.flujo)} / (1 + ${pct(r.tasaMercadoPeriodoPct)})^${t}`,
      );
  }
}

/** Fórmula, fórmula con los valores puestos y resultado de una celda del flujo o de un indicador. */
export function explicar(r: Resultado, que: Que): Explicacion {
  if (typeof que === 'object') {
    const fila = r.flujo[que.periodo - 1];
    if (!fila || !COLUMNAS.includes(que.columna)) {
      throw new ErrorDeEntrada('que', `No hay una celda ${que.columna} en el periodo ${que.periodo}. El flujo va del 1 al ${r.periodos}.`);
    }
    return explicarCelda(r, fila, que.columna);
  }
  const { caso, flujo } = r;
  const f = r.pagosPorAnio;
  const base = caso.baseDias ?? 360;
  const k = pct(r.tasaMercadoPeriodoPct);
  const suma = (bonista: boolean) =>
    (caso.costos ?? []).reduce((s, c) => s + (c.paga === (bonista ? 'bonista' : 'emisor') ? c.pct : 0), 0);
  const delPeriodo = (tea: number, resultado: number): Explicacion => ({
    formula: 'i = (1 + TEA)^(1 / f) − 1',
    sustitucion: `(1 + ${pct(tea)})^(1 / ${f}) − 1`,
    resultado,
    unidad: '%',
  });
  const rendimiento = (nombre: string, quien: 'trea' | 'tcea', monto: number): Explicacion => ({
    formula: `${nombre} = (1 + r)^f − 1, con r tal que Σ flujo_t / (1 + r)^t = ${quien === 'trea' ? 'lo que paga el bonista' : 'lo que recibe el emisor'}`,
    sustitucion: `(1 + ${pct(r[quien].tasaPeriodoPct)})^${f} − 1`,
    resultado: r[quien].pct,
    unidad: '%',
    detalle: `r se halla por bisección: ${terminos(flujo, (x) => `${num(x.flujo)} / (1 + r)^${x.periodo}`)} = ${num(monto)}. Residuo: ${r[quien].residuo.toExponential(2)}.`,
  });
  const valuacion = () => {
    if (!r.valuacion) throw new ErrorDeEntrada('fechaValuacion', 'Este caso no tiene fecha de valuación. Agrégala para ver esta cuenta.');
    return r.valuacion;
  };
  switch (que) {
    case 'teaCupon':
      return explicarTea(caso.cupon, r.teaCuponPct, base);
    case 'teaMercado':
      return explicarTea(caso.mercado, r.teaMercadoPct, base);
    case 'tasaCuponPeriodo':
      return delPeriodo(r.teaCuponPct, r.tasaCuponPeriodoPct);
    case 'tasaMercadoPeriodo':
      return delPeriodo(r.teaMercadoPct, r.tasaMercadoPeriodoPct);
    case 'precio':
      return {
        formula: 'precio = Σ flujo_t / (1 + k)^t',
        sustitucion: terminos(flujo, (x) => `${num(x.flujo)} / (1 + ${k})^${x.periodo}`),
        resultado: r.precio,
        unidad: 'moneda',
      };
    case 'dmac':
      return {
        formula: 'Dmac = Σ t × VP_t / (precio × f)',
        sustitucion: `(${terminos(flujo, (x) => `${x.periodo} × ${num(x.valorPresente)}`)}) / (${num(r.precio)} × ${f})`,
        resultado: r.dmac,
        unidad: 'años',
      };
    case 'dmod':
      return {
        formula: 'Dmod = Dmac / (1 + k), con k la tasa de mercado del periodo',
        sustitucion: `${num(r.dmac)} / (1 + ${k})`,
        resultado: r.dmod,
        unidad: 'años',
      };
    case 'convexidad':
      return {
        formula: 'convexidad = Σ t × (t + 1) × VP_t / (precio × (1 + k)^2 × f^2)',
        sustitucion: `(${terminos(flujo, (x) => `${x.periodo} × ${x.periodo + 1} × ${num(x.valorPresente)}`)}) / (${num(r.precio)} × (1 + ${k})^2 × ${f}^2)`,
        resultado: r.convexidad,
        unidad: 'años²',
      };
    case 'pagaBonista':
      return {
        formula: 'paga el bonista = nominal × (colocación + costos del bonista)',
        sustitucion: `${num(caso.nominal)} × (${pct(r.colocacionPct)} + ${pct(suma(true))})`,
        resultado: r.pagaBonista,
        unidad: 'moneda',
      };
    case 'recibeEmisor':
      return {
        formula: 'recibe el emisor = nominal × (colocación − costos del emisor)',
        sustitucion: `${num(caso.nominal)} × (${pct(r.colocacionPct)} − ${pct(suma(false))})`,
        resultado: r.recibeEmisor,
        unidad: 'moneda',
      };
    case 'trea':
      return rendimiento('TREA', 'trea', r.pagaBonista);
    case 'tcea':
      return rendimiento('TCEA', 'tcea', r.recibeEmisor);
    case 'fraccion': {
      const v = valuacion();
      return {
        formula: `fracción = días transcurridos / días del periodo (${base === 360 ? '30E/360' : 'días de calendario'})`,
        sustitucion: `${v.diasTranscurridos} / ${v.diasPeriodo}`,
        resultado: v.fraccion,
        unidad: 'fracción',
      };
    }
    case 'precioSucio': {
      const v = valuacion();
      return {
        formula: 'precio sucio = Σ flujo_t / (1 + k)^(t − periodos ya pagados − fracción)',
        sustitucion: terminos(
          flujo.slice(v.periodo - 1),
          (x) => `${num(x.flujo)} / (1 + ${k})^(${x.periodo} − ${v.periodo - 1} − ${num(v.fraccion)})`,
        ),
        resultado: v.precioSucio,
        unidad: 'moneda',
      };
    }
    case 'interesCorrido': {
      const v = valuacion();
      const actual = flujo[v.periodo - 1]!;
      return {
        formula: 'interés corrido = cupón que se pagará en este periodo × fracción',
        sustitucion: `${num(actual.cuota - actual.amortizacion)} × ${num(v.fraccion)}`,
        resultado: v.interesCorrido,
        unidad: 'moneda',
      };
    }
    case 'precioLimpio': {
      const v = valuacion();
      return {
        formula: 'precio limpio = precio sucio − interés corrido',
        sustitucion: `${num(v.precioSucio)} − ${num(v.interesCorrido)}`,
        resultado: v.precioLimpio,
        unidad: 'moneda',
      };
    }
    default:
      throw new ErrorDeEntrada('que', `No hay una cuenta llamada «${String(que)}».`);
  }
}
