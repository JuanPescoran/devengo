import type { Comprobacion } from '../nucleo';

export interface Titular {
  titulo: string;
  tono: 'mal' | 'ojo' | 'bien';
}

/** Cómo se titula lo que devolvió `comprobar`: un aviso sin desvío no se presenta como acierto. */
export function titular(c: Comprobacion): Titular {
  if (c.desvio) return { titulo: `Periodo ${c.desvio.periodo}: aquí se torció`, tono: 'mal' };
  if (c.errores.length > 0) return { titulo: 'Entra en el margen, pero revisa', tono: 'ojo' };
  return { titulo: c.comparados < c.periodos ? 'Sin desvíos en lo que pegaste' : 'Sin desvíos', tono: 'bien' };
}
