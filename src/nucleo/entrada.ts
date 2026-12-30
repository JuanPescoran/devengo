import { ErrorDeEntrada } from './errores';
import { calendario } from './fechas';
import { conMiles, nombreDe } from './nombres';
import { CAPITALIZACIONES, PAGOS_POR_ANIO, type Capitalizacion, type Caso, type Tasa } from './tipos';

export const MAX_ANIOS = 100;

export interface Datos {
  nominal: number;
  n: number;
  f: number;
  base: 360 | 365;
  metodo: Caso['metodo'];
  g: number;
  graciaTotal: boolean;
  primaPct: number;
  costosEmisorPct: number;
  costosBonistaPct: number;
  teaCupon: number;
  teaMercado: number;
  fechas?: string[];
}

function numero(valor: unknown, campo: string, min: number, max: number): number {
  if (typeof valor !== 'number' || !Number.isFinite(valor) || valor < min || valor > max) {
    throw new ErrorDeEntrada(campo, `En ${nombreDe(campo)} llegó «${String(valor)}». Escribe un número entre ${conMiles(String(min))} y ${conMiles(String(max))}.`);
  }
  return valor;
}

function unoDe<T>(valor: unknown, campo: string, opciones: readonly T[]): T {
  if (!opciones.includes(valor as T)) {
    throw new ErrorDeEntrada(campo, `En ${nombreDe(campo)} llegó «${String(valor)}». Elige una de estas opciones: ${opciones.join(', ')}.`);
  }
  return valor as T;
}

export function capitalizacionesPorAnio(capitalizacion: Capitalizacion, base: 360 | 365): number {
  const m = CAPITALIZACIONES[capitalizacion];
  return m === 'base' ? base : m;
}

export const anualizar = (nominal: number, m: number) => Math.expm1(m * Math.log1p(nominal / m));

export const delPeriodo = (tea: number, f: number) => Math.expm1(Math.log1p(tea) / f);

function efectivaAnual(tasa: Tasa, campo: string, base: 360 | 365): number {
  if (!tasa) throw new ErrorDeEntrada(campo, `Falta ${nombreDe(campo)}. Indica su tipo y su porcentaje.`);
  unoDe(tasa.tipo, `${campo}.tipo`, ['efectiva', 'nominal']);
  const valor = numero(tasa.pct, `${campo}.pct`, 0, 1000) / 100;
  if (tasa.tipo === 'efectiva') return valor;
  unoDe(tasa.capitalizacion, `${campo}.capitalizacion`, Object.keys(CAPITALIZACIONES));
  return anualizar(valor, capitalizacionesPorAnio(tasa.capitalizacion, base));
}

/** Valida un caso y lo deja en las unidades del cálculo: tasas como fracción y plazo en periodos. */
export function normalizar(caso: Caso): Datos {
  const nominal = numero(caso.nominal, 'nominal', 0.01, 1e12);
  const base = unoDe(caso.baseDias ?? 360, 'baseDias', [360, 365] as const);
  if (!caso.plazo) throw new ErrorDeEntrada('plazo', 'Falta el plazo. Indica los años o las fechas de emisión y vencimiento.');
  const f = unoDe<number>(caso.plazo.pagosPorAnio, 'plazo.pagosPorAnio', PAGOS_POR_ANIO);
  let n: number;
  let fechas: string[] | undefined;
  if ('emision' in caso.plazo) {
    fechas = calendario(caso.plazo.emision, caso.plazo.vencimiento, f);
    n = fechas.length - 1;
  } else {
    const periodos = numero(caso.plazo.anios, 'plazo.anios', 1 / f, MAX_ANIOS) * f;
    n = Math.round(periodos);
    if (Math.abs(periodos - n) > 1e-9) {
      throw new ErrorDeEntrada(
        'plazo.anios',
        `${caso.plazo.anios} años con ${f} pagos por año da ${periodos} periodos. Cambia el plazo o la frecuencia para que salga un número entero.`,
      );
    }
  }
  if (n > MAX_ANIOS * f) throw new ErrorDeEntrada('plazo.vencimiento', `El plazo pasa de ${MAX_ANIOS} años. Acerca el vencimiento.`);

  const g = numero(caso.gracia ? caso.gracia.periodos : 0, 'gracia.periodos', 0, MAX_ANIOS * 12);
  if (!Number.isInteger(g) || g >= n) {
    throw new ErrorDeEntrada('gracia.periodos', `La gracia es de ${g} periodos y el bono tiene ${n}. Usa un entero menor que ${n}.`);
  }
  if (caso.gracia) unoDe(caso.gracia.tipo, 'gracia.tipo', ['total', 'parcial']);

  const costos = caso.costos ?? [];
  if (!Array.isArray(costos)) throw new ErrorDeEntrada('costos', 'Los costos van en una lista. Deja la lista vacía si no hay.');
  const suma = { emisor: 0, bonista: 0 };
  costos.forEach((costo, i) => {
    if (!costo) throw new ErrorDeEntrada(`costos[${i}]`, `El costo ${i + 1} está vacío. Complétalo o quítalo de la lista.`);
    const paga = unoDe(costo.paga, `costos[${i}].paga`, ['emisor', 'bonista'] as const);
    suma[paga] += numero(costo.pct, `costos[${i}].pct`, 0, 100);
  });
  if (caso.colocacionPct !== undefined) numero(caso.colocacionPct, 'colocacionPct', 0.01, 1000);

  return {
    nominal,
    n,
    f,
    base,
    fechas,
    metodo: unoDe(caso.metodo, 'metodo', ['bullet', 'frances', 'aleman'] as const),
    g,
    graciaTotal: caso.gracia?.tipo === 'total',
    primaPct: numero(caso.primaPct ?? 0, 'primaPct', 0, 100),
    costosEmisorPct: suma.emisor,
    costosBonistaPct: suma.bonista,
    teaCupon: efectivaAnual(caso.cupon, 'cupon', base),
    teaMercado: efectivaAnual(caso.mercado, 'mercado', base),
  };
}
