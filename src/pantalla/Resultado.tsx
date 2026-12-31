import { useMemo, useState } from 'react';
import { contar, fechaCorta, redactarReclamo, soles as conEspacio, type Pago, type Veredicto } from 'domino-calculo';
import { junto, mesDe } from './fechas';
import { corregir, fichasDe, queRevisar } from './tablas';
import { Tablero } from './Tablero';

const soles = (x: number) => junto(conEspacio(x));
const cifra = (x: number) => x.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function Resultado({ pago, veredicto: v }: { pago: Pago; veredicto: Veredicto }) {
  const { vista, meses, cada } = useMemo(() => fichasDe(v), [v]);
  const filas = useMemo(() => corregir(v), [v]);
  const reclamo = redactarReclamo(pago, v);
  const rojas = vista.fichas.filter((f) => f.mal).length;
  const revisar = queRevisar(v.dudas);
  return (
    <>
      <div className="ancho">{titular(v)}</div>
      {!v.dudas.length && (
        <>
          <div className="mesa chica"><Tablero meses={meses} vista={vista} /></div>
          <p className="ancho pie">
            {cada === 1 ? 'Cada ficha es una cuota.' : `Cada ficha son ${cada} cuotas.`} {rojas ? 'Las rojas debían caer y siguen en pie.' : 'Las caídas ya no las pagas.'}
          </p>
        </>
      )}
      <div className="ancho">
        {revisar.length > 0 && <><ul>{revisar.map((r) => <li key={r}>{r}</li>)}</ul><p>Casi siempre es un error al copiar. Compara con el papel del banco y vuelve a comprobar.</p></>}
        {!revisar.length && v.hallazgos.length > 0 && <ul>{v.hallazgos.map((h, k) => <li key={k}>{junto(contar(h))}</li>)}</ul>}
        {!revisar.length && v.nuevo && <Hoja filas={filas} bien={!v.hallazgos.length} />}
        {reclamo && <Reclamo texto={reclamo} />}
      </div>
    </>
  );
}

function titular({ dudas, nuevo, hallazgos, deMas, esperado, sinPago, reparto }: Veredicto) {
  if (dudas.length) return <h3>Revisa lo que copiaste</h3>;
  if (!nuevo) {
    const menos = sinPago.cuotas.length - esperado.cuotas.length;
    return (
      <>
        <h3>{menos ? `Deben quedarte ${esperado.cuotas.length} cuotas de ${soles(esperado.cuota)}` : `Tu cuota debe bajar a ${soles(esperado.cuota)}`}</h3>
        <p>Terminas en {mesDe(esperado.cuotas.at(-1)!.fecha)}. Ese día se cobran {soles(reparto.interes)} de interés y el resto baja tu deuda a {soles(reparto.debia - reparto.capital)}. Puede quedar hasta en {soles(reparto.debia - reparto.capitalMinimo)} si cobran los seguros del mes completo.</p>
      </>
    );
  }
  if (!hallazgos.length) return <><h3>El banco lo aplicó bien</h3><p>Tu deuda bajó lo que tenía que bajar. Te quedan {nuevo.cuotas.length} cuotas.</p></>;
  return <h3>{deMas > 1 ? <>No cuadra: pagarías cerca de {soles(deMas)} de más</> : 'Hay algo que no cuadra'}</h3>;
}

/** El cronograma del banco corregido con lapicero rojo. */
function Hoja({ filas, bien }: { filas: ReturnType<typeof corregir>; bien: boolean }) {
  return (
    <div className="hoja">
      <b className={bien ? 'nota' : 'nota no'}>{bien ? 'Bien' : 'Mal'}</b>
      <table>
        <caption>El cronograma nuevo</caption>
        <thead><tr><th scope="col">Fecha</th><th scope="col">Interés</th><th scope="col">Saldo</th></tr></thead>
        <tbody>
          {filas.map(({ cuota, mal }) => (
            <tr key={cuota.n}>
              <th scope="row">{fechaCorta(cuota.fecha)}</th>
              {(['interes', 'saldo'] as const).map((columna) => (
                <td key={columna}>
                  {mal?.columna === columna ? (
                    <span className="mal">
                      <s>{cifra(cuota[columna])}</s>
                      <svg viewBox="0 0 120 44" preserveAspectRatio="none" aria-hidden="true"><path pathLength="1" d="M30 7C62-1 113 3 115 20c2 18-46 23-74 20C12 37 1 27 6 16 11 6 48 1 84 6" /></svg>
                      <ins>{cifra(mal.corresponde)}</ins>
                    </span>
                  ) : cifra(cuota[columna])}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Reclamo({ texto }: { texto: string }) {
  const [aviso, setAviso] = useState('Copiar el reclamo');
  const copiar = () => navigator.clipboard.writeText(texto).then(() => setAviso('Copiado'), () => setAviso('Selecciona el texto y cópialo'));
  return (
    <>
      <h3>Tu reclamo, listo para enviar</h3>
      <pre>{junto(texto)}</pre>
      <div className="mandos"><button type="button" className="fuerte" onClick={copiar}>{aviso}</button></div>
      <p className="chico">Es una ayuda para reclamar, no asesoría legal. Primero va al banco; si no responde o no lo corrige, puedes ir a Indecopi.</p>
    </>
  );
}
