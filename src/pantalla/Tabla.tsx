import { useState } from 'react';
import { COLUMNAS, type Que, type Resultado } from '../nucleo';
import { cifra, NOMBRES } from './formato';

export function Tabla({ r, alAbrir }: { r: Resultado; alAbrir: (q: Que) => void }) {
  const [todo, setTodo] = useState(false);
  const filas = todo ? r.flujo : r.flujo.slice(0, 24);
  return (
    <>
      <div className="desliza" tabIndex={0} role="region" aria-label="Tabla del flujo, se desliza de lado">
        <table>
          <thead>
            <tr>
              <th scope="col">N.º</th>
              {COLUMNAS.map((c) => (
                <th scope="col" key={c}>
                  {NOMBRES[c]}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filas.map((f) => (
              <tr key={f.periodo}>
                <th scope="row">{f.periodo}</th>
                {COLUMNAS.map((c) => (
                  <td key={c}>
                    <button type="button" aria-label={`${NOMBRES[c]} del periodo ${f.periodo}: ${cifra(f[c])}`} onClick={() => alAbrir({ periodo: f.periodo, columna: c })}>
                      {cifra(f[c])}
                    </button>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {r.flujo.length > 24 && (
        <button type="button" onClick={() => setTodo(!todo)}>
          {todo ? 'Ver solo los primeros 24' : `Ver los ${r.flujo.length} periodos`}
        </button>
      )}
    </>
  );
}
