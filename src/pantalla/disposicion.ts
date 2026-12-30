export interface Pieza {
  x: number;
  y: number;
  celda: number;
  lado: number;
}

export interface Lamina {
  piezas: Pieza[];
  alto: number;
  agrandadas: boolean;
}

function acomodar(pesos: number[], ancho: number, k: number, minimo: number, hueco: number): Lamina {
  const lados = pesos.map((p) => Math.min(ancho, Math.max(minimo - 8, k * Math.sqrt(Math.max(p, 0)))));
  const celdas = lados.map((lado) => Math.max(minimo, lado));
  const filas: number[][] = [[]];
  let usado = 0;
  celdas.forEach((celda, i) => {
    const fila = filas[filas.length - 1]!;
    const sola = i > 0 && celda > 2.5 * celdas[i - 1]!;
    if (fila.length > 0 && (sola || usado + hueco + celda > ancho)) {
      filas.push([i]);
      usado = celda;
    } else {
      usado += (fila.length > 0 ? hueco : 0) + celda;
      fila.push(i);
    }
  });
  const piezas: Pieza[] = [];
  let y = 0;
  for (const fila of filas) {
    const altoFila = Math.max(0, ...fila.map((i) => celdas[i]!));
    let x = (ancho - fila.reduce((s, i) => s + celdas[i]!, 0) - hueco * (fila.length - 1)) / 2;
    for (const i of fila) {
      piezas[i] = { x, y: y + altoFila - celdas[i]!, celda: celdas[i]!, lado: lados[i]! };
      x += celdas[i]! + hueco;
    }
    y += altoFila + hueco;
  }
  return { piezas, alto: Math.max(0, y - hueco), agrandadas: pesos.some((p, i) => p > 0 && k * Math.sqrt(p) < lados[i]! - 0.5) };
}

/** Acomoda cuadrados de área proporcional al peso dentro de un ancho y, si se puede, de un alto. */
export function disponer(pesos: number[], ancho: number, alto: number): Lamina {
  const apretado = ancho < 420 && pesos.length > 8 && pesos.length <= 16;
  const minimo = apretado ? 30 : pesos.length > 16 ? 32 : 44;
  const hueco = apretado ? 4 : pesos.length > 16 ? 5 : 8;
  let bajo = 0;
  let tope = Math.min(ancho, alto) / Math.sqrt(Math.max(1e-9, ...pesos));
  for (let i = 0; i < 40; i++) {
    const medio = (bajo + tope) / 2;
    const prueba = acomodar(pesos, ancho, medio, minimo, hueco);
    const filas = new Set(prueba.piezas.map((p) => p.y + p.celda)).size;
    if (prueba.alto <= alto && (!apretado || filas <= 2)) bajo = medio;
    else tope = medio;
  }
  return acomodar(pesos, ancho, bajo, minimo, hueco);
}

export const MAX_PIEZAS = 48;

export interface Grupo {
  desde: number;
  hasta: number;
  flujo: number;
  valor: number;
  interes: number;
  principal: number;
  prima: number;
}

/** Junta periodos seguidos cuando son demasiados para tocarlos uno por uno. */
export function agrupar(
  filas: { periodo: number; flujo: number; valorPresente: number; cuota: number; amortizacion: number; prima: number }[],
): Grupo[] {
  const salto = Math.ceil(filas.length / MAX_PIEZAS);
  const grupos: Grupo[] = [];
  for (let i = 0; i < filas.length; i += salto) {
    const parte = filas.slice(i, i + salto);
    grupos.push({
      desde: parte[0]!.periodo,
      hasta: parte[parte.length - 1]!.periodo,
      flujo: parte.reduce((s, f) => s + f.flujo, 0),
      valor: parte.reduce((s, f) => s + f.valorPresente, 0),
      interes: parte.reduce((s, f) => s + f.cuota - f.amortizacion, 0),
      principal: parte.reduce((s, f) => s + f.amortizacion, 0),
      prima: parte.reduce((s, f) => s + f.prima, 0),
    });
  }
  return grupos;
}

/** Periodos de la tabla corta: los primeros y el último. */
export function periodosCortos(total: number): number[] {
  return total <= 4 ? Array.from({ length: total }, (_, i) => i + 1) : [1, 2, 3, total];
}
