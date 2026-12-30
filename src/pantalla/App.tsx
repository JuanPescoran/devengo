import { useMemo, useRef, useState } from 'react';
import { EJEMPLO, ErrorDeEntrada, explicar, resolver, type Caso, type Columna, type Comprobacion, type Indicador, type Que } from '../nucleo';
import { Comparar, type Pegado } from './Comparar';
import { Cuenta } from './Cuenta';
import { conUnidad, cifra, INDICADORES, NOMBRES } from './formato';
import { Formulario } from './Formulario';
import { aCampos, aCaso, type Campos } from './formulario';
import { Logo } from './Logo';
import { Mesa } from './Mesa';
import { Resumen } from './Resumen';
import { Tabla } from './Tabla';
import { titular } from './veredicto';

const VACIO: Campos = {
  ...aCampos(EJEMPLO),
  nominal: '',
  anios: '',
  cupon: { tipo: 'efectiva', pct: '', capitalizacion: 'semestral' },
  mercado: { tipo: 'efectiva', pct: '', capitalizacion: 'semestral' },
  colocacion: '',
  costos: [],
};

const lista: Indicador[] = ['dmac', 'dmod', 'convexidad', 'trea', 'tcea', 'pagaBonista', 'recibeEmisor', 'teaCupon', 'teaMercado', 'tasaCuponPeriodo', 'tasaMercadoPeriodo'];

const suave = (id: string) =>
  document.getElementById(id)?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });

export function App() {
  const [caso, setCaso] = useState<Caso | null>(EJEMPLO);
  const [campos, setCampos] = useState(() => aCampos(EJEMPLO));
  const [error, setError] = useState<ErrorDeEntrada | null>(null);
  const [errorTasa, setErrorTasa] = useState('');
  const [abierta, setAbierta] = useState<Que | null>(null);
  const [comparando, setComparando] = useState(false);
  const [pegado, setPegado] = useState<Pegado>({ columna: 'interes', texto: '' });
  const [juicio, setJuicio] = useState<{ c: Comprobacion; columna: Columna } | null>(null);
  const veredicto = useRef<HTMLDivElement>(null);
  const r = useMemo(() => (caso ? resolver(caso) : null), [caso]);

  const poner = (nuevo: Caso | null) => {
    setCaso(nuevo);
    setJuicio(null);
    setError(null);
    setErrorTasa('');
  };

  const intentar = (c: Campos) => {
    try {
      const nuevo = aCaso(c);
      resolver(nuevo);
      poner(nuevo);
      return true;
    } catch (e) {
      if (!(e instanceof ErrorDeEntrada)) throw e;
      setError(e);
      return false;
    }
  };

  const moverTasa = (pct: number) => {
    if (!caso) return;
    const c = { ...campos, mercado: { ...campos.mercado, pct: String(pct) } };
    setCampos(c);
    const nuevo = { ...caso, mercado: { ...caso.mercado, pct } };
    try {
      resolver(nuevo);
      poner(nuevo);
    } catch (e) {
      if (!(e instanceof ErrorDeEntrada)) throw e;
      setErrorTasa(e.message);
    }
  };

  const tasa = caso?.mercado.pct ?? 0;
  const tope = Math.max(20, Math.ceil(tasa / 10) * 10);
  const valuadas: Indicador[] = r?.valuacion ? ['precioSucio', 'interesCorrido', 'precioLimpio', 'fraccion'] : [];

  return (
    <>
      <header className="cabecera">
        <a className="marca" href="#inicio">
          <Logo />
          Devengo
        </a>
        <a href="#tu-bono">Cambiar el bono</a>
      </header>
      <main>
        <section className={juicio ? 'portada juzgada' : 'portada'} id="inicio" aria-labelledby="titulo">
          <div className="intro">
            <h1 id="titulo">¿En qué fila se torció tu bono?</h1>
            <p className="bajada">Lo encendido es lo que vale hoy. Toca un cupón.</p>
          </div>
          {r ? (
            <>
              <button type="button" className="precio" onClick={() => setAbierta('precio')}>
                <span>Precio hoy</span>
                <output aria-live="polite">{cifra(r.precio)}</output>
                <span>ver la cuenta</span>
              </button>
              {juicio && (
                <div className={`veredicto ${titular(juicio.c).tono}`} role="status" ref={veredicto} tabIndex={-1}>
                  <h2>{titular(juicio.c).titulo}</h2>
                  <p>
                    {NOMBRES[juicio.columna]}. {juicio.c.mensaje}
                  </p>
                  <div className="botones">
                    {juicio.c.desvio && (
                      <button type="button" onClick={() => setAbierta({ periodo: juicio.c.desvio!.periodo, columna: juicio.columna })}>
                        Abrir esa cuenta
                      </button>
                    )}
                    <button type="button" onClick={() => setJuicio(null)}>
                      Quitar la marca
                    </button>
                  </div>
                </div>
              )}
              {!juicio && <Resumen r={r} alAbrir={(periodo) => setAbierta({ periodo, columna: 'valorPresente' })} />}
              <Mesa
                r={r}
                juicio={juicio?.c ?? null}
                abierto={abierta && typeof abierta === 'object' ? abierta.periodo : null}
                alAbrir={(periodo) => setAbierta({ periodo, columna: juicio?.c.desvio?.periodo === periodo ? juicio.columna : 'valorPresente' })}
              />
              <div className="mandos">
                <label className="tasa">
                  <span>
                    Tasa de mercado {caso?.mercado.tipo} <output>{tasa} %</output>
                  </span>
                  <input type="range" min={0} max={tope} step={0.25} value={tasa} aria-valuetext={`${tasa} por ciento`} onChange={(e) => moverTasa(Number(e.target.value))} />
                </label>
                {errorTasa && (
                  <p className="error" role="alert">
                    {errorTasa}
                  </p>
                )}
                <button type="button" className="principal" onClick={() => setComparando(true)}>
                  Comparar con mi Excel
                </button>
              </div>
            </>
          ) : (
            <div className="mesa vacia">
              <p>La mesa está vacía. Escribe tu bono o vuelve al ejemplo.</p>
              <a className="principal" href="#tu-bono">
                Escribir mi bono
              </a>
            </div>
          )}
        </section>

        {r && (
          <section aria-labelledby="t-indicadores">
            <h2 id="t-indicadores">Cada número abre su cuenta</h2>
            <ul className="indicadores">
              {[...valuadas, ...lista].map((que) => {
                const e = explicar(r, que);
                return (
                  <li key={que}>
                    <button type="button" onClick={() => setAbierta(que)}>
                      <span>{INDICADORES[que]}</span>
                      <b>{e.unidad === 'moneda' ? cifra(e.resultado) : conUnidad(e.resultado, e.unidad)}</b>
                    </button>
                  </li>
                );
              })}
            </ul>
            <p className="nota">TREA y TCEA vienen de la norma de préstamos y depósitos (Res. SBS 3274-2017). En bonos es una analogía de clase.</p>
          </section>
        )}

        <section id="tu-bono" aria-labelledby="t-bono">
          <h2 id="t-bono">Pon el bono de tu ejercicio</h2>
          <Formulario
            campos={campos}
            error={error}
            alCambiar={(c) => {
              setCampos({ ...campos, ...c });
              setError(null);
            }}
            alEnviar={() => {
              if (intentar(campos)) suave('inicio');
            }}
            alVaciar={() => {
              setCampos(VACIO);
              poner(null);
            }}
            alEjemplo={() => {
              setCampos(aCampos(EJEMPLO));
              poner(EJEMPLO);
              suave('inicio');
            }}
          />
        </section>

        {r && (
          <section aria-labelledby="t-tabla">
            <h2 id="t-tabla">El flujo, celda por celda</h2>
            <Tabla r={r} alAbrir={setAbierta} />
          </section>
        )}
      </main>
      <footer>
        <p>Para estudiar, no para liquidar operaciones ni para decidir inversiones. No calcula impuestos, inflación ni tasa flotante.</p>
        <p>Todo se calcula en tu equipo. Licencia MIT. Letras: Fraunces e Instrument Sans, con licencia SIL OFL 1.1.</p>
      </footer>
      {r && abierta && <Cuenta r={r} que={abierta} alCambiar={setAbierta} alCerrar={() => setAbierta(null)} />}
      {r && caso && comparando && (
        <Comparar
          caso={caso}
          periodos={r.periodos}
          pegado={pegado}
          alPegar={setPegado}
          alCerrar={() => setComparando(false)}
          alComparar={(c, columna) => {
            setJuicio({ c, columna });
            setComparando(false);
            requestAnimationFrame(() => {
              veredicto.current?.focus({ preventScroll: true });
              suave('inicio');
            });
          }}
        />
      )}
    </>
  );
}
