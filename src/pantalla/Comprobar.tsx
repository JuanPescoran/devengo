import { useRef, useState, type FormEvent } from 'react';
import { comprobarPago, ErrorDeEntrada, leerCronograma, type Eleccion, type Pago, type Veredicto } from 'domino-calculo';
import { deMuestra } from './ejemplo';
import { Resultado } from './Resultado';

const VACIO = { antes: '', nuevo: '', fecha: '', monto: '' };
const ELECCIONES = [['plazo', 'El número de cuotas'], ['cuota', 'El monto de la cuota'], ['nada', 'Nadie me preguntó']] as const;

/** Donde se pega lo propio. Todo se calcula aquí mismo y nada sale del equipo. */
export function Comprobar() {
  const [datos, setDatos] = useState(VACIO);
  const [eleccion, setEleccion] = useState<(typeof ELECCIONES)[number][0]>('plazo');
  const [listo, setListo] = useState<{ pago: Pago; veredicto: Veredicto; vez: number } | null>(null);
  const [error, setError] = useState('');
  const salida = useRef<HTMLDivElement>(null);
  const campo = (nombre: keyof typeof VACIO) => ({ id: nombre, value: datos[nombre], onChange: (e: { target: { value: string } }) => setDatos({ ...datos, [nombre]: e.target.value }) });

  const comprobar = (e: FormEvent) => {
    e.preventDefault();
    try {
      const antes = leerCronograma(datos.antes);
      if (!datos.fecha) throw new ErrorDeEntrada('fecha', 'Pon la fecha en que hiciste el pago.');
      const pago = { fecha: datos.fecha, monto: Number(datos.monto.replace(/[^\d.]/g, '')), eleccion: eleccion === 'nada' ? null : (eleccion as Eleccion) };
      const veredicto = comprobarPago(antes, pago, datos.nuevo.trim() ? leerCronograma(datos.nuevo, antes) : undefined);
      setError('');
      setListo({ pago, veredicto, vez: (listo?.vez ?? 0) + 1 });
    } catch (falla) {
      setListo(null);
      setError(falla instanceof ErrorDeEntrada ? falla.message : 'No pude leer lo que pegaste. Revisa que estén todas las filas.');
    }
    requestAnimationFrame(() => salida.current?.scrollIntoView({ block: 'start' }));
  };

  return (
    <section className="comprobar" id="comprobar">
      <div className="ancho">
        <h2>¿Y el tuyo?</h2>
        <p>Copia las tablas del PDF, de Excel o de la app del banco. Sin tu nombre ni tu número de cuenta. Nada sale de este equipo.</p>
        <form onSubmit={comprobar}>
          <label htmlFor="antes">El cronograma de antes del pago</label>
          <textarea rows={4} spellCheck={false} placeholder="Pega aquí todas las filas" {...campo('antes')} />
          <div className="dos">
            <div><label htmlFor="fecha">Qué día pagaste</label><input type="date" {...campo('fecha')} /></div>
            <div><label htmlFor="monto">Cuánto adelantaste, sin la cuota del mes</label><input inputMode="decimal" placeholder="2,000.00" {...campo('monto')} /></div>
          </div>
          <fieldset>
            <legend>¿Qué pediste reducir?</legend>
            {ELECCIONES.map(([valor, texto]) => (
              <label key={valor}><input type="radio" name="eleccion" checked={eleccion === valor} onChange={() => setEleccion(valor)} /> {texto}</label>
            ))}
          </fieldset>
          <label htmlFor="nuevo">El cronograma nuevo, si ya te lo dieron</label>
          <textarea rows={4} spellCheck={false} placeholder="Si lo dejas vacío, verás cómo debería quedar" {...campo('nuevo')} />
          <div className="mandos">
            <button className="fuerte">Comprobar mi pago</button>
            <button type="button" onClick={() => { setDatos(deMuestra()); setEleccion('plazo'); }}>Llenar con un ejemplo</button>
          </div>
        </form>
      </div>
      <div ref={salida} className="salida" role="status">
        {error && <div className="ancho"><h3>Todavía no puedo comprobarlo</h3><p>{error}</p></div>}
        {listo && <Resultado key={listo.vez} pago={listo.pago} veredicto={listo.veredicto} />}
      </div>
    </section>
  );
}
