import { nombreDe } from './nombres';
import { ErrorDeEntrada } from './errores';

interface Dia {
  a: number;
  m: number;
  d: number;
}

const finDeMes = (a: number, m: number) => new Date(Date.UTC(a, m, 0)).getUTCDate();

const aTexto = ({ a, m, d }: Dia) => `${a}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;

export function leerFecha(texto: unknown, campo: string): Dia {
  const partes = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(texto));
  const [a, m, d] = [Number(partes?.[1]), Number(partes?.[2]), Number(partes?.[3])];
  if (!partes || a < 1900 || a > 2200 || m < 1 || m > 12 || d < 1 || d > finDeMes(a, m)) {
    throw new ErrorDeEntrada(
      campo,
      `La fecha «${String(texto)}» de ${nombreDe(campo)} no existe o está mal escrita. Usa AAAA-MM-DD entre 1900 y 2200, por ejemplo 2027-03-15.`,
    );
  }
  return { a, m, d };
}

/** Fechas de la emisión y de cada pago, contadas hacia atrás desde el vencimiento. */
export function calendario(emision: string, vencimiento: string, pagosPorAnio: number): string[] {
  const inicio = leerFecha(emision, 'plazo.emision');
  const fin = leerFecha(vencimiento, 'plazo.vencimiento');
  const salto = 12 / pagosPorAnio;
  const esFinDeMes = fin.d === finDeMes(fin.a, fin.m);
  const reglas = esFinDeMes ? [31, fin.d, Math.max(fin.d, inicio.d)] : [fin.d];
  const atras = (periodos: number, dia = reglas[0]!): string => {
    const total = fin.a * 12 + fin.m - 1 - periodos * salto;
    const a = Math.floor(total / 12);
    const m = total - a * 12 + 1;
    return aTexto({ a, m, d: Math.min(dia, finDeMes(a, m)) });
  };
  if (vencimiento <= emision) {
    throw new ErrorDeEntrada('plazo.vencimiento', `El vencimiento (${vencimiento}) tiene que ser posterior a la emisión (${emision}).`);
  }
  const meses = (fin.a - inicio.a) * 12 + fin.m - inicio.m;
  const n = Math.round(meses / salto);
  const dia = reglas.find((regla) => atras(n, regla) === emision);
  if (n < 1 || dia === undefined) {
    const cercana = atras(Math.max(1, n));
    throw new ErrorDeEntrada(
      'plazo.emision',
      `Entre ${emision} y ${vencimiento} no entra un número entero de periodos de ${salto} meses. Cambia la emisión, por ejemplo a ${cercana}. No se calculan periodos irregulares.`,
    );
  }
  return Array.from({ length: n + 1 }, (_, i) => atras(n - i, dia));
}

/** Días entre dos fechas: 30E/360 con base 360, días de calendario con base 365. */
export function dias(desde: string, hasta: string, base: 360 | 365): number {
  const x = leerFecha(desde, 'fecha');
  const y = leerFecha(hasta, 'fecha');
  if (base === 360) return (y.a - x.a) * 360 + (y.m - x.m) * 30 + Math.min(y.d, 30) - Math.min(x.d, 30);
  return (Date.UTC(y.a, y.m - 1, y.d) - Date.UTC(x.a, x.m - 1, x.d)) / 86_400_000;
}
