const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'setiembre', 'octubre', 'noviembre', 'diciembre'];

export const mesDe = (fecha: string) => `${MESES[Number(fecha.slice(5, 7)) - 1]} de ${fecha.slice(0, 4)}`;
/** Una cantidad redonda va sin céntimos. */
export const redondo = (texto: string) => texto.replace(/\.00$/, '');
/** S/ y su cifra no se separan al cambiar de línea. */
export const junto = (texto: string) => texto.replace(/S\/ (?=\d)/g, 'S/\u00a0');
