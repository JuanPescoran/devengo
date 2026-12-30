import { useState } from 'react';
import { comprobar, ErrorDeEntrada, leerColumna, COLUMNAS, type Caso, type Columna, type Comprobacion } from '../nucleo';
import { NOMBRES } from './formato';
import { Hoja } from './Hoja';

export interface Pegado {
  columna: Columna;
  texto: string;
}

export function Comparar({
  caso,
  periodos,
  pegado,
  alPegar,
  alComparar,
  alCerrar,
}: {
  caso: Caso;
  periodos: number;
  pegado: Pegado;
  alPegar: (p: Pegado) => void;
  alComparar: (c: Comprobacion, columna: Columna) => void;
  alCerrar: () => void;
}) {
  const [error, setError] = useState('');
  const comparar = (p: Pegado) => {
    try {
      alComparar(comprobar(caso, p.columna, leerColumna(p.texto)), p.columna);
    } catch (e) {
      if (!(e instanceof ErrorDeEntrada)) throw e;
      setError(e.message);
    }
  };
  const ejemplo = () => {
    const texto = Array.from({ length: Math.min(periodos, 12) }, () => String(Math.round((caso.nominal * caso.cupon.pct) / caso.plazo.pagosPorAnio) / 100)).join('\n');
    alPegar({ columna: 'interes', texto });
    setError('');
  };
  return (
    <Hoja titulo="Compara con tu Excel" alCerrar={alCerrar}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          comparar(pegado);
        }}
        noValidate
      >
        <label>
          ¿Qué columna copiaste?
          <select value={pegado.columna} onChange={(e) => alPegar({ ...pegado, columna: e.target.value as Columna })}>
            {COLUMNAS.map((c) => (
              <option key={c} value={c}>
                {NOMBRES[c]}
              </option>
            ))}
          </select>
        </label>
        <label>
          Pega la columna, desde el periodo 1
          <textarea
            rows={6}
            inputMode="decimal"
            spellCheck={false}
            value={pegado.texto}
            placeholder={'Un número por fila, sin encabezado'}
            aria-invalid={error !== ''}
            aria-describedby={error ? 'error-comparar' : undefined}
            onChange={(e) => {
              alPegar({ ...pegado, texto: e.target.value });
              setError('');
            }}
          />
        </label>
        {error && (
          <p className="error" role="alert" id="error-comparar">
            {error}
          </p>
        )}
        <div className="botones">
          <button type="submit" className="principal">
            Buscar mi fila
          </button>
          {caso.cupon.tipo === 'efectiva' && caso.cupon.pct > 0 && (
            <button type="button" onClick={ejemplo}>
              Poner un ejemplo con error
            </button>
          )}
        </div>
        <p className="nota">Lo que pegas no sale de tu equipo.</p>
      </form>
    </Hoja>
  );
}
