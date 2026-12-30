import { ErrorDeEntrada } from './errores';

const decimalesDe = (numero: string): number => {
  const [mantisa = '', exponente = '0'] = numero.toLowerCase().split('e');
  return Math.max(0, (mantisa.split('.')[1]?.length ?? 0) - Number(exponente));
};

/** Unidad del último decimal escrito en la columna: 0.01 si hay dos decimales. Los residuos casi cero no cuentan. */
export function unidadEscrita(valores: number[]): number {
  const escritos = (valores as { decimales?: number }).decimales;
  const decimales = escritos ?? Math.max(0, ...valores.filter((v) => Math.abs(v) >= 1e-6).map((v) => decimalesDe(String(v))));
  return 10 ** -Math.min(decimales, 10);
}

/** Convierte una columna copiada de Excel, con punto decimal, en números. Recuerda cuántos decimales traía. */
export function leerColumna(texto: string): number[] {
  let decimales = 0;
  const lineas = texto.replace(/[\u00a0\u202f]/g, ' ').replace(/\s+$/, '').split(/\r\n|\r|\n/);
  if (lineas.length === 1 && lineas[0] === '') {
    throw new ErrorDeEntrada('columna', 'No pegaste nada. Copia tu columna en Excel, desde el periodo 1, y pégala.');
  }
  const valores = lineas.map((linea, indice) => {
    const fila = indice + 1;
    const fallo = (motivo: string) => new ErrorDeEntrada('columna', `Fila ${fila}: ${motivo}`);
    if (linea.trim().includes('\t')) throw fallo('hay más de una columna. Copia solo una.');
    let limpio = linea.trim().replace(/(US\$|S\/\.?|\$)/i, '').trim();
    const entreParentesis = /^\((.*)\)$/.exec(limpio);
    if (entreParentesis) limpio = entreParentesis[1]!.trim();
    limpio = limpio.replace(/^([-−])\s*/, '-');
    if (limpio === '-' && linea.trim() !== '') return 0;
    if (limpio === '') throw fallo('está vacía. Escribe 0 si ese periodo vale cero, y quita el encabezado.');
    if (!/^-?(\d+|[1-9]\d{0,2}(,\d{3})+|[1-9]\d{0,2}( \d{3})+)(\.\d+)?(e[+-]?\d+)?$/i.test(limpio) || !Number.isFinite(Number(limpio.replace(/[, ]/g, '')))) {
      throw fallo(`«${linea.trim()}» no es un número. Usa punto decimal y copia solo los valores, sin encabezado ni %.`);
    }
    const sinMiles = limpio.replace(/[, ]/g, '');
    const valor = Number(sinMiles);
    if (Math.abs(valor) >= 1e-6) decimales = Math.max(decimales, decimalesDe(sinMiles));
    return entreParentesis ? -valor : valor;
  });
  return Object.defineProperty(valores, 'decimales', { value: decimales });
}
