import { describe, expect, it } from 'vitest';
import { corregir, fichasDe, queRevisar } from '../../src/pantalla/tablas';
import { comprobarPago, leerCronograma, type Eleccion } from 'domino-calculo';
import { credito, cronogramaDe, textoDe } from '../ayuda';

const antes = cronogramaDe('paita-antes');
const juzgar = (nuevo: string | undefined, eleccion: Eleccion = 'plazo') =>
  comprobarPago(antes, { fecha: '2022-02-27', monto: 3000, eleccion }, nuevo === undefined ? undefined : leerCronograma(nuevo, antes));
const sinPago = textoDe('paita-antes').trim().split('\n').slice(13).join('\n');

describe('las fichas de un préstamo', () => {
  it('si todo está bien, no hay rojas', () => {
    const { vista } = fichasDe(juzgar(textoDe('paita-menos-plazo')));
    expect(vista.fichas.some((f) => f.mal)).toBe(false);
    expect(vista.fichas.filter((f) => !f.cae)).toHaveLength(9);
  });

  it('si el pago no se aplicó, las que debían caer quedan rojas', () => {
    const { vista } = fichasDe(juzgar(sinPago));
    expect(vista.fichas).toHaveLength(12);
    expect(vista.fichas.filter((f) => f.mal).length).toBeGreaterThan(2);
    expect(vista.fichas.some((f) => f.cae)).toBe(false);
  });

  it('un crédito de 20 años cabe en 40 fichas y lo dice', () => {
    const casa = credito(200000, 0.0064, 240);
    const { vista, cada, meses } = fichasDe(comprobarPago(casa, { fecha: casa.cuotas[11]!.fecha, monto: 20000, eleccion: 'plazo' }));
    expect(cada).toBe(6);
    expect(vista.fichas).toHaveLength(38);
    expect(meses.every((m) => m === null)).toBe(true);
  });
});

describe('la hoja corregida', () => {
  it('marca el saldo de la primera cuota cuando la deuda no bajó', () => {
    const [primera, ...resto] = corregir(juzgar(sinPago));
    expect(primera!.mal).toMatchObject({ columna: 'saldo' });
    expect(primera!.mal!.corresponde).toBeLessThan(primera!.cuota.saldo);
    expect(resto.every((f) => f.mal === null)).toBe(true);
  });

  it('trae la fila del interés inflado aunque esté lejos', () => {
    const inflado = textoDe('paita-menos-plazo').replace('54.29\t4.99\t0.00\t733.83', '84.29\t4.99\t0.00\t763.83');
    const filas = corregir(juzgar(inflado));
    expect(filas).toHaveLength(5);
    expect(filas.at(-1)).toMatchObject({ cuota: { n: 18 }, mal: { columna: 'interes', corresponde: 54.29 } });
  });

  it('sin cronograma nuevo no hay hoja', () => {
    expect(corregir(juzgar(undefined))).toEqual([]);
  });
});

describe('qué volver a copiar', () => {
  const revisar = (cambia: (texto: string) => string) => queRevisar(juzgar(cambia(textoDe('paita-menos-plazo'))).dudas);

  it('no pide nada si todo se copió bien, aunque las columnas vengan en otro orden', () => {
    expect(revisar((t) => t)).toEqual([]);
    expect(revisar((t) => t.split('\n').map((l) => { const c = l.split('\t'); return [c[0], c[1], c[2], c[6], c[4], c[5], c[3], c[7]].join('\t'); }).join('\n'))).toEqual([]);
  });

  it('dice qué cuota y por qué', () => {
    expect(revisar((t) => t.replace('87.91', '97.91'))).toEqual(['En el cronograma nuevo, las cifras de la cuota 16 no suman.']);
    expect(revisar((t) => t.replace('03/05/2022', '31/02/2022'))[0]).toBe('En el cronograma nuevo, la fecha de la cuota 15 no existe o no calza con su interés.');
  });
});
