import { explicar, type Columna, type Que, type Resultado } from '../nucleo';
import { COLUMNAS } from '../nucleo';
import { cifra, conUnidad, INDICADORES, NOMBRES } from './formato';
import { Hoja } from './Hoja';

function Pasos({ r, que }: { r: Resultado; que: Que }) {
  const e = explicar(r, que);
  return (
    <div className="cuenta" aria-live="polite">
      <p className="rotulo">Fórmula</p>
      <p className="formula">{e.formula}</p>
      <p className="rotulo">Con tus valores</p>
      <p className="sustitucion">{e.sustitucion}</p>
      <p className="rotulo">Resultado</p>
      <p className="resultado">{conUnidad(e.resultado, e.unidad)}</p>
      {e.detalle && <p className="detalle">{e.detalle}</p>}
    </div>
  );
}

export function Cuenta({ r, que, alCambiar, alCerrar }: { r: Resultado; que: Que; alCambiar: (q: Que) => void; alCerrar: () => void }) {
  if (typeof que !== 'object') {
    return (
      <Hoja titulo={INDICADORES[que]} alCerrar={alCerrar}>
        <Pasos r={r} que={que} />
      </Hoja>
    );
  }
  const { periodo, columna } = que;
  const fila = r.flujo[periodo - 1]!;
  const ir = (p: number, c: Columna = columna) => alCambiar({ periodo: p, columna: c });
  return (
    <Hoja titulo={`Cupón ${periodo} de ${r.periodos}`} alCerrar={alCerrar}>
      <p className="resumen">
        Paga <b>{cifra(fila.flujo)}</b> y hoy vale <b className="luz-texto">{cifra(fila.valorPresente)}</b>
        {fila.fecha && <> · {fila.fecha}</>}
      </p>
      <div className="pestanas" role="group" aria-label="Qué cuenta abrir">
        {COLUMNAS.map((c) => (
          <button type="button" key={c} aria-pressed={c === columna} onClick={() => ir(periodo, c)}>
            {NOMBRES[c]}
          </button>
        ))}
      </div>
      <Pasos r={r} que={que} />
      <div className="paso-cupon">
        <button type="button" disabled={periodo === 1} onClick={() => ir(periodo - 1)}>
          Cupón anterior
        </button>
        <button type="button" disabled={periodo === r.periodos} onClick={() => ir(periodo + 1)}>
          Cupón siguiente
        </button>
      </div>
    </Hoja>
  );
}
