import { Fragment } from 'react';
import type { Resultado } from '../nucleo';
import { periodosCortos } from './disposicion';
import { cifra } from './formato';

export function Resumen({ r, alAbrir }: { r: Resultado; alAbrir: (periodo: number) => void }) {
  return (
    <table className="resumen-flujo">
      <caption>Lo que paga y lo que vale hoy</caption>
      <thead>
        <tr>
          <th scope="col">Cupón</th>
          <th scope="col">Paga</th>
          <th scope="col">Vale hoy</th>
        </tr>
      </thead>
      <tbody>
        {periodosCortos(r.periodos).map((p, i, todos) => {
          const fila = r.flujo[p - 1]!;
          return (
            <Fragment key={p}>
              {p - (todos[i - 1] ?? 0) > 1 && (
                <tr aria-hidden="true">
                  <td colSpan={3}>⋯</td>
                </tr>
              )}
              <tr>
                <th scope="row">
                  <button type="button" aria-label={`Abrir la cuenta del cupón ${p}`} onClick={() => alAbrir(p)}>
                    {p}
                  </button>
                </th>
                <td>{cifra(fila.flujo)}</td>
                <td>{cifra(fila.valorPresente)}</td>
              </tr>
            </Fragment>
          );
        })}
      </tbody>
      <tfoot>
        <tr>
          <th scope="row" colSpan={2}>
            Precio: la suma de los {r.periodos}
          </th>
          <td>{cifra(r.precio)}</td>
        </tr>
      </tfoot>
    </table>
  );
}
