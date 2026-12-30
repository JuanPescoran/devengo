import { conMiles, ErrorDeEntrada, type Capitalizacion, type Caso, type Metodo, type Tasa } from '../nucleo';

export interface CamposTasa {
  tipo: Tasa['tipo'];
  pct: string;
  capitalizacion: Capitalizacion;
}

export interface Campos {
  nominal: string;
  modoPlazo: 'anios' | 'fechas';
  anios: string;
  emision: string;
  vencimiento: string;
  pagosPorAnio: string;
  cupon: CamposTasa;
  mercado: CamposTasa;
  metodo: Metodo;
  graciaTipo: 'ninguna' | 'total' | 'parcial';
  graciaPeriodos: string;
  colocacion: string;
  prima: string;
  costos: { pct: string; paga: 'emisor' | 'bonista' }[];
  baseDias: '360' | '365';
  fechaValuacion: string;
}

const tasaACampos = (t: Tasa): CamposTasa => ({
  tipo: t.tipo,
  pct: String(t.pct),
  capitalizacion: t.tipo === 'nominal' ? t.capitalizacion : 'semestral',
});

export function aCampos(caso: Caso): Campos {
  const { plazo } = caso;
  return {
    nominal: conMiles(String(caso.nominal)),
    modoPlazo: 'anios' in plazo ? 'anios' : 'fechas',
    anios: 'anios' in plazo ? String(plazo.anios) : '',
    emision: 'emision' in plazo ? plazo.emision : '',
    vencimiento: 'emision' in plazo ? plazo.vencimiento : '',
    pagosPorAnio: String(plazo.pagosPorAnio),
    cupon: tasaACampos(caso.cupon),
    mercado: tasaACampos(caso.mercado),
    metodo: caso.metodo,
    graciaTipo: caso.gracia?.tipo ?? 'ninguna',
    graciaPeriodos: caso.gracia ? String(caso.gracia.periodos) : '',
    colocacion: caso.colocacionPct === undefined ? '' : String(caso.colocacionPct),
    prima: caso.primaPct === undefined ? '' : String(caso.primaPct),
    costos: (caso.costos ?? []).map((c) => ({ pct: String(c.pct), paga: c.paga })),
    baseDias: caso.baseDias === 365 ? '365' : '360',
    fechaValuacion: caso.fechaValuacion ?? '',
  };
}

function numero(texto: string, campo: string, nombre: string): number {
  const limpio = texto.trim();
  if (limpio === '') throw new ErrorDeEntrada(campo, `Falta un dato: ${nombre}. Escribe un número.`);
  if (!/^-?((\d+|[1-9]\d{0,2}(,\d{3})+)(\.\d*)?|\.\d+)$/.test(limpio)) {
    throw new ErrorDeEntrada(campo, `En ${nombre} escribiste «${limpio}». Usa punto decimal y, si quieres, coma de miles: 1,000.50.`);
  }
  return Number(limpio.replace(/,/g, ''));
}

function tasa(c: CamposTasa, campo: string, nombre: string): Tasa {
  const pct = numero(c.pct, `${campo}.pct`, nombre);
  return c.tipo === 'efectiva' ? { tipo: 'efectiva', pct } : { tipo: 'nominal', pct, capitalizacion: c.capitalizacion };
}

/** Convierte lo escrito en el formulario en un caso. Lanza `ErrorDeEntrada` si falta o no es un número. */
export function aCaso(c: Campos): Caso {
  const nominal = numero(c.nominal, 'nominal', 'el valor nominal');
  const pagosPorAnio = Number(c.pagosPorAnio);
  if (c.modoPlazo === 'fechas' && (!c.emision || !c.vencimiento)) {
    throw new ErrorDeEntrada(c.emision ? 'plazo.vencimiento' : 'plazo.emision', 'Faltan las fechas. Elige la de emisión y la de vencimiento.');
  }
  const caso: Caso = {
    nominal,
    plazo:
      c.modoPlazo === 'anios'
        ? { anios: numero(c.anios, 'plazo.anios', 'el plazo en años'), pagosPorAnio }
        : { emision: c.emision, vencimiento: c.vencimiento, pagosPorAnio },
    cupon: tasa(c.cupon, 'cupon', 'la tasa cupón'),
    mercado: tasa(c.mercado, 'mercado', 'la tasa de mercado'),
    metodo: c.metodo,
    baseDias: c.baseDias === '365' ? 365 : 360,
  };
  if (c.graciaTipo !== 'ninguna') {
    caso.gracia = { tipo: c.graciaTipo, periodos: numero(c.graciaPeriodos, 'gracia.periodos', 'los periodos de gracia') };
  }
  if (c.colocacion.trim() !== '') caso.colocacionPct = numero(c.colocacion, 'colocacionPct', 'la colocación');
  if (c.prima.trim() !== '') caso.primaPct = numero(c.prima, 'primaPct', 'la prima');
  if (c.costos.length > 0) {
    caso.costos = c.costos.map((costo, i) => ({
      nombre: `Costo ${i + 1}`,
      pct: numero(costo.pct, `costos[${i}].pct`, `el costo ${i + 1}`),
      paga: costo.paga,
    }));
  }
  if (c.modoPlazo === 'fechas' && c.fechaValuacion) caso.fechaValuacion = c.fechaValuacion;
  return caso;
}
