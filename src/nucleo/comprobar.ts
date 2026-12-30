import { unidadEscrita } from './columna';
import { anualizar, capitalizacionesPorAnio, delPeriodo, normalizar, type Datos } from './entrada';
import { ErrorDeEntrada } from './errores';
import { conMiles } from './nombres';
import { construirFlujo, type Variante } from './flujo';
import { CAPITALIZACIONES, COLUMNAS, type Capitalizacion, type Caso, type Columna, type Tasa } from './tipos';

export type CodigoDeError =
  | 'efectiva-entre-f'
  | 'nominal-como-efectiva'
  | 'capitalizacion-equivocada'
  | 'gracia-sin-capitalizar'
  | 'amortiza-sobre-nominal'
  | 'descuento-corrido';

export interface ErrorTipico {
  codigo: CodigoDeError;
  descripcion: string;
}

export interface Comprobacion {
  comparados: number;
  periodos: number;
  desvio: { periodo: number; esperado: number; tuyo: number; diferencia: number } | null;
  errores: ErrorTipico[];
  sinSigno: boolean;
  mensaje: string;
}

interface Intento extends ErrorTipico {
  i: number;
  k: number;
  variante?: Variante;
}

function otrasLecturas(tasa: Tasa, tea: number, d: Datos): (ErrorTipico & { tea?: number; periodo: number })[] {
  const lecturas: (ErrorTipico & { periodo: number })[] = [
    { codigo: 'efectiva-entre-f', descripcion: `dividiste la tasa efectiva anual entre ${d.f}, en vez de usar (1 + TEA)^(1/${d.f}) − 1`, periodo: tea / d.f },
  ];
  if (tasa.tipo !== 'nominal') return lecturas;
  const j = tasa.pct / 100;
  lecturas.push({ codigo: 'nominal-como-efectiva', descripcion: 'trataste la tasa nominal como si fuera efectiva anual', periodo: delPeriodo(j, d.f) });
  const propia = capitalizacionesPorAnio(tasa.capitalizacion, d.base);
  for (const nombre of Object.keys(CAPITALIZACIONES) as Capitalizacion[]) {
    const m = capitalizacionesPorAnio(nombre, d.base);
    if (m === propia || m === 1) continue;
    lecturas.push({
      codigo: 'capitalizacion-equivocada',
      descripcion: `usaste capitalización ${nombre} en vez de ${tasa.capitalizacion}`,
      periodo: delPeriodo(anualizar(j, m), d.f),
    });
  }
  return lecturas;
}

function intentos(caso: Caso, d: Datos, i: number, k: number): Intento[] {
  const delCupon = otrasLecturas(caso.cupon, d.teaCupon, d);
  const delMercado = otrasLecturas(caso.mercado, d.teaMercado, d);
  const lista: Intento[] = [];
  for (const x of delCupon) lista.push({ codigo: x.codigo, descripcion: `En la tasa cupón, ${x.descripcion}.`, i: x.periodo, k });
  for (const x of delMercado) lista.push({ codigo: x.codigo, descripcion: `En la tasa de mercado, ${x.descripcion}.`, i, k: x.periodo });
  for (const x of delCupon) {
    const y = delMercado.find((otra) => otra.descripcion === x.descripcion);
    if (y) lista.push({ codigo: x.codigo, descripcion: `En las dos tasas, ${x.descripcion}.`, i: x.periodo, k: y.periodo });
  }
  if (d.graciaTotal && d.g > 0) {
    lista.push(
      { codigo: 'gracia-sin-capitalizar', descripcion: 'En la gracia total no sumaste el interés al saldo.', i, k, variante: { sinCapitalizar: true } },
      { codigo: 'amortiza-sobre-nominal', descripcion: 'Amortizaste sobre el nominal, no sobre el saldo capitalizado.', i, k, variante: { amortizaSobreNominal: true } },
    );
  }
  lista.push(
    { codigo: 'descuento-corrido', descripcion: 'Descontaste cada flujo un periodo de menos (usaste t − 1).', i, k, variante: { desfase: -1 } },
    { codigo: 'descuento-corrido', descripcion: 'Descontaste cada flujo un periodo de más (usaste t + 1).', i, k, variante: { desfase: 1 } },
  );
  return lista;
}

/**
 * Compara una columna del alumno, desde el periodo 1, contra el flujo correcto.
 * Si se desvía, busca cuáles errores típicos reproducen todos sus valores.
 */
export function comprobar(caso: Caso, columna: Columna, valoresDelAlumno: number[], tolerancia?: number): Comprobacion {
  if (!COLUMNAS.includes(columna)) throw new ErrorDeEntrada('columna', `No existe la columna «${String(columna)}». Elige una columna del flujo.`);
  if (tolerancia !== undefined && !(Number.isFinite(tolerancia) && tolerancia >= 0)) throw new ErrorDeEntrada('tolerancia', 'La tolerancia tiene que ser un número de 0 en adelante.');
  const d = normalizar(caso);
  const i = delPeriodo(d.teaCupon, d.f);
  const k = delPeriodo(d.teaMercado, d.f);
  const correcta = construirFlujo(d, i, k).map((fila) => fila[columna]);
  if (valoresDelAlumno.length === 0) throw new ErrorDeEntrada('valoresDelAlumno', 'No hay valores. Pega tu columna desde el periodo 1.');
  if (valoresDelAlumno.length > d.n) {
    throw new ErrorDeEntrada(
      'valoresDelAlumno',
      `Pegaste ${valoresDelAlumno.length} valores y el bono tiene ${d.n} periodos. Empieza en el periodo 1, sin la fila 0, sin encabezado y sin totales.`,
    );
  }
  valoresDelAlumno.forEach((valor, t) => {
    if (!Number.isFinite(valor)) throw new ErrorDeEntrada('valoresDelAlumno', `El valor del periodo ${t + 1} no es un número. Corrígelo.`);
  });

  const sinSigno = valoresDelAlumno.some((v) => v < 0) && valoresDelAlumno.every((v) => v <= 0) && correcta.every((v) => v >= 0);
  const tuyos = sinSigno ? valoresDelAlumno.map(Math.abs) : valoresDelAlumno;
  const unidad = unidadEscrita(valoresDelAlumno);
  const margen = tolerancia ?? Math.max(d.nominal * 1e-5, unidad);
  const lejos = (a: number, b: number) => Math.abs(a - b) > margen + 1e-9;
  const primero = tuyos.findIndex((v, t) => lejos(v, correcta[t]!));
  const nota = sinSigno ? ' Tus valores venían en negativo, como los devuelve PAGO en Excel: se compararon sin signo.' : '';
  const base = { comparados: tuyos.length, periodos: d.n, sinSigno };

  const reproducen = (sirve: (suya: number[]) => boolean): ErrorTipico[] => {
    const vistas: { codigo: CodigoDeError; suya: number[] }[] = [];
    const errores: ErrorTipico[] = [];
    for (const intento of intentos(caso, d, i, k)) {
      const suya = construirFlujo(d, intento.i, intento.k, intento.variante).map((fila) => fila[columna]);
      if (!sirve(suya)) continue;
      if (vistas.some((otra) => otra.codigo === intento.codigo && otra.suya.every((v, t) => v === suya[t]))) continue;
      vistas.push({ codigo: intento.codigo, suya });
      errores.push({ codigo: intento.codigo, descripcion: intento.descripcion });
    }
    return errores;
  };

  if (primero < 0) {
    const alcance = tuyos.length === d.n ? `Los ${d.n} periodos coinciden.` : `Los ${tuyos.length} periodos que pegaste coinciden; no se revisaron los otros ${d.n - tuyos.length}.`;
    const distancia = (otra: number[]) => Math.max(...tuyos.map((v, t) => Math.abs(v - otra[t]!)));
    const propia = distancia(correcta);
    const errores =
      propia > d.nominal * 1e-12 + 1e-9
        ? reproducen((suya) => distancia(suya) <= unidad / 2 + 1e-9 && distancia(suya) < propia / 2)
        : [];
    const aviso = errores.length
      ? ` Pero tus valores calzan mejor con un error típico que con la cuenta correcta: ${errores.map((e) => e.descripcion).join(' ')} La diferencia entra en la tolerancia, así que no es seguro: revisa esa cuenta o copia la columna con más decimales.`
      : '';
    return { ...base, desvio: null, errores, mensaje: alcance + aviso + nota };
  }

  const errores = reproducen((suya) => lejos(suya[primero]!, correcta[primero]!) && tuyos.every((v, t) => !lejos(v, suya[t]!)));

  const filaCero = columna === 'saldoInicial' || columna === 'saldoFinal' ? d.nominal : 0;
  const corrida =
    tuyos.length > 1 &&
    [filaCero, ...correcta].slice(0, tuyos.length).every((v, t) => !lejos(tuyos[t]!, v)) &&
    (primero === 0 || tuyos.some((v) => lejos(v, tuyos[0]!)));
  const desvio = {
    periodo: primero + 1,
    esperado: correcta[primero]!,
    tuyo: tuyos[primero]!,
    diferencia: tuyos[primero]! - correcta[primero]!,
  };
  const donde = `Te desvías desde el periodo ${desvio.periodo}: va ${conMiles(desvio.esperado.toFixed(2))} y tienes ${conMiles(desvio.tuyo.toFixed(2))}.`;
  const causa = corrida
    ? 'Tus valores son los correctos corridos un periodo: parece que pegaste la fila 0. Empieza en el periodo 1.'
    : errores.length === 0
      ? 'Ningún error típico de la lista reproduce tu columna, así que no se adivina la causa. Abre la cuenta de ese periodo y compárala con tu fórmula.'
      : errores.length === 1
        ? errores[0]!.descripcion
        : `Tu columna calza con más de un error y con ella sola no se puede saber cuál: ${errores.map((e) => e.descripcion).join(' ')}`;
  return { ...base, desvio, errores, mensaje: `${donde} ${causa}${nota}` };
}
