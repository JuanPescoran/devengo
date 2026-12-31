import type { Cuota, Hallazgo, Veredicto } from 'domino-calculo';
import type { Vista } from './fichas/tablero';

const MAXIMO = 40;
const FILAS = 5;

export interface Correccion {
  cuota: Cuota;
  /** Lo que el banco puso mal en esa fila y lo que correspondía. */
  mal: { columna: 'interes' | 'saldo'; corresponde: number } | null;
}

/** Las fichas de un préstamo cualquiera. Si son muchas, cada ficha junta varias cuotas. */
export function fichasDe({ sinPago, esperado, nuevo }: Veredicto): { vista: Vista; meses: (number | null)[]; cada: number } {
  const total = sinPago.cuotas.length;
  const cada = Math.ceil(total / MAXIMO);
  const n = Math.ceil(total / cada);
  const fin = (r: { cuotas: Cuota[] }) => sinPago.cuotas.filter((c) => c.fecha <= r.cuotas.at(-1)!.fecha).length;
  const [debenQuedar, siguen] = [fin(esperado), nuevo ? fin(nuevo) : fin(esperado)];
  const primera = Array.from({ length: n }, (_, k) => k * cada);
  return {
    cada,
    meses: primera.map((k) => (cada === 1 ? Number(sinPago.cuotas[k]!.fecha.slice(5, 7)) : null)),
    vista: { fichas: primera.map((k) => ({ cae: k >= siguen, mal: k >= debenQuedar && k < siguen, banco: 0 })), paga: siguen < total, invita: null },
  };
}

/** Las filas del cronograma nuevo con la cifra que no cuadra, si se puede señalar una. */
export function corregir({ nuevo, esperado, hallazgos }: Veredicto): Correccion[] {
  if (!nuevo) return [];
  const males = new Map<number, Correccion['mal']>();
  const deuda = hallazgos.some((h) => ['capital', 'sin-aplicar', 'adelanto', 'mes-completo'].includes(h.que));
  const primera = nuevo.cuotas[0]!;
  const suya = esperado.cuotas.find((c) => c.fecha.slice(0, 7) === primera.fecha.slice(0, 7));
  if (deuda && suya) males.set(primera.n, { columna: 'saldo', corresponde: suya.saldo });
  for (const h of hallazgos) {
    const [n, corresponde] = interesMalo(h);
    if (n !== null) males.set(n, { columna: 'interes', corresponde });
  }
  const filas = nuevo.cuotas.map((cuota) => ({ cuota, mal: males.get(cuota.n) ?? null }));
  const marcadas = filas.filter((f, k) => k >= 3 && f.mal).slice(0, FILAS - 3);
  return [...filas.slice(0, FILAS - marcadas.length), ...marcadas];
}

function interesMalo(h: Hallazgo): [number | null, number] {
  if (h.que === 'dias-repetidos') return [h.cuota, h.corresponde];
  return h.que === 'cuota' ? [h.desvio.cuota, h.desvio.esperado] : [null, 0];
}


const NO_CUADRA: Record<Veredicto['dudas'][number]['por'], (cuales: string) => string> = {
  suma: (c) => `las cifras de ${c} no suman.`,
  saldo: (c) => `el saldo de ${c} no baja lo que dice el capital.`,
  fecha: (c) => `la fecha de ${c} no existe o no calza con su interés.`,
  fila: (c) => `falta o no se lee ${c}.`,
};

/** Qué volver a copiar, por cronograma y motivo. Si falta una cuota, el saldo no baja por eso y no se menciona. */
export function queRevisar(dudas: Veredicto['dudas']): string[] {
  return (['antes', 'nuevo'] as const).flatMap((donde) => {
    const suyas = dudas.filter((d) => d.donde === donde);
    const faltaAlgo = suyas.some((d) => d.por === 'fecha' || d.por === 'fila');
    return (['fecha', 'fila', 'suma', 'saldo'] as const).filter((por) => por !== 'saldo' || !faltaAlgo).flatMap((por) => {
      const cuotas = suyas.filter((d) => d.por === por).map((d) => d.cuota);
      const cuales = cuotas.length > 1 ? `las cuotas ${cuotas.slice(0, -1).join(', ')} y ${cuotas.at(-1)}` : `la cuota ${cuotas[0]}`;
      return cuotas.length ? [`En el cronograma ${donde === 'antes' ? 'anterior' : 'nuevo'}, ${NO_CUADRA[por](cuales)}`] : [];
    });
  });
}
