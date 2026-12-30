import { ErrorDeEntrada } from './errores';

/** Convierte una columna copiada de Excel, con punto decimal, en números. */
export function leerColumna(texto: string): number[] {
  const lineas = texto.replace(/[\u00a0\u202f]/g, ' ').replace(/\s+$/, '').split(/\r\n|\r|\n/);
  if (lineas.length === 1 && lineas[0] === '') {
    throw new ErrorDeEntrada('columna', 'No pegaste nada. Copia tu columna en Excel, desde el periodo 1, y pégala.');
  }
  return lineas.map((linea, indice) => {
    const fila = indice + 1;
    const fallo = (motivo: string) => new ErrorDeEntrada('columna', `Fila ${fila}: ${motivo}`);
    if (linea.trim().includes('\t')) throw fallo('hay más de una columna. Copia solo una.');
    let limpio = linea.trim().replace(/(US\$|S\/\.?|\$)/i, '').trim();
    const entreParentesis = /^\((.*)\)$/.exec(limpio);
    if (entreParentesis) limpio = entreParentesis[1]!.trim();
    limpio = limpio.replace(/^([-−])\s*/, '-');
    if (limpio === '-' && linea.trim() !== '') return 0;
    if (limpio === '') throw fallo('está vacía. Escribe 0 si ese periodo vale cero, y quita el encabezado.');
    if (!/^-?(\d+|[1-9]\d{0,2}(,\d{3})+|[1-9]\d{0,2}( \d{3})+)(\.\d+)?$/.test(limpio)) {
      throw fallo(`«${linea.trim()}» no es un número. Usa punto decimal y copia solo los valores, sin encabezado ni %.`);
    }
    const valor = Number(limpio.replace(/[, ]/g, ''));
    return entreParentesis ? -valor : valor;
  });
}
