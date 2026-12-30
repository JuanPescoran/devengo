import { useLayoutEffect, useRef, useState } from 'react';
import type { Comprobacion, Resultado } from '../nucleo';
import { agrupar, disponer } from './disposicion';
import { cifra } from './formato';
import { titular } from './veredicto';

export function Mesa({
  r,
  abierto,
  juicio,
  alAbrir,
}: {
  r: Resultado;
  abierto: number | null;
  juicio: Comprobacion | null;
  alAbrir: (periodo: number) => void;
}) {
  const caja = useRef<HTMLDivElement>(null);
  const [medida, setMedida] = useState({ ancho: 0, alto: 0 });
  useLayoutEffect(() => {
    const nodo = caja.current!;
    const medir = () => setMedida({ ancho: nodo.clientWidth, alto: nodo.clientHeight });
    medir();
    const vigia = new ResizeObserver(medir);
    vigia.observe(nodo);
    return () => vigia.disconnect();
  }, []);

  const grupos = agrupar(r.flujo);
  const margen = 8;
  const techo = 44;
  const util = { ancho: Math.max(0, medida.ancho - margen * 2), alto: Math.max(0, medida.alto - margen - techo) };
  const lamina = util.ancho ? disponer(grupos.map((g) => g.flujo), util.ancho, util.alto) : null;
  const subida = lamina ? Math.max(0, (util.alto - lamina.alto) / 2) : 0;
  const desvio = juicio?.desvio?.periodo ?? null;
  const objetivo = desvio === null ? -1 : grupos.findIndex((g) => desvio >= g.desde && desvio <= g.hasta);
  const piezaObjetivo = lamina?.piezas[objetivo];
  const lampara = piezaObjetivo
    ? { x: piezaObjetivo.x + margen + piezaObjetivo.celda / 2, y: piezaObjetivo.y + techo + subida + piezaObjetivo.celda / 2 }
    : { x: medida.ancho * 0.72, y: 0 };

  return (
    <div className={`mesa${objetivo >= 0 ? ' juzgando' : ''}${juicio && titular(juicio).tono === 'bien' ? ' calza' : ''}`}>
      <div className="foco" aria-hidden="true" style={{ transform: `translate(${lampara.x}px, ${lampara.y}px)` }} />
      <div className="haz" aria-hidden="true" style={{ transform: `translateX(${lampara.x}px)`, height: Math.max(0, lampara.y - 20) }} />
      <div className="lampara" aria-hidden="true" style={{ transform: `translateX(${Math.min(Math.max(lampara.x, 30), medida.ancho - 30)}px)` }}>
        <span key={desvio ?? 'quieta'} />
      </div>
      <div ref={caja} className="lamina" style={{ minHeight: lamina ? lamina.alto + margen + techo : undefined }}>
        <ul aria-label="Cupones del bono">
          {lamina?.piezas.map((p, i) => {
            const g = grupos[i]!;
            const parte = g.flujo > 0 ? Math.min(1, g.valor / g.flujo) : 0;
            const cx = p.x + margen + p.celda / 2;
            const nombre = g.desde === g.hasta ? `Cupón ${g.desde}` : `Cupones ${g.desde} a ${g.hasta}`;
            const marca = i === objetivo ? ' señalado' : abierto !== null && abierto >= g.desde && abierto <= g.hasta ? ' cortado' : '';
            return (
              <li key={`${g.desde}-${g.hasta}`}>
                <button
                  type="button"
                  className={`cupon${marca}${g.flujo > 0 ? '' : ' vacio'}`}
                  style={{
                    transform: `translate(${p.x + margen}px, ${p.y + techo + subida}px)`,
                    width: p.celda,
                    height: p.celda,
                    filter: `drop-shadow(0 2px 0 rgb(132 78 84 / 0.9)) drop-shadow(${((cx - lampara.x) / 45).toFixed(1)}px 7px 5px rgb(1 3 16 / 0.75))`,
                  }}
                  aria-label={`${nombre}: paga ${cifra(g.flujo)}, de eso ${cifra(g.interes)} es cupón y ${cifra(g.principal)} principal${g.prima ? ` más ${cifra(g.prima)} de prima` : ''}; hoy vale ${cifra(g.valor)}${i === objetivo ? '. Aquí te desviaste' : ''}`}
                  onClick={() => alAbrir(i === objetivo ? desvio! : g.desde)}
                >
                  <span className="papel" style={{ width: p.lado, height: p.lado }}>
                    <span className="encendido" style={{ height: `${parte * 100}%` }} />
                    <span className="trama" />
                    {p.lado >= 112 ? (
                      <span className={`impreso${p.lado >= 290 ? ' ancho' : ''}`}>
                        <span className="rubro">
                          {g.desde === g.hasta ? `Cupón ${g.desde} de ${r.periodos}` : `Cupones ${g.desde} a ${g.hasta}`}
                        </span>
                        <span className="partes">
                          <span>
                            Cupón <b>{cifra(g.interes)}</b>
                          </span>
                          <span>
                            Principal <b>{cifra(g.principal)}</b>
                          </span>
                          {g.prima > 0 && (
                            <span>
                              Prima <b>{cifra(g.prima)}</b>
                            </span>
                          )}
                        </span>
                        <span className="totales">
                          {p.lado >= 150 && (
                            <span>
                              Paga <b>{cifra(g.flujo)}</b>
                            </span>
                          )}
                          <span>
                            Vale hoy <b>{cifra(g.valor)}</b>
                          </span>
                        </span>
                      </span>
                    ) : (
                      <>
                        {p.lado >= 24 && <span className="numero">{g.desde}</span>}
                        {p.lado >= 70 && <span className="monto">{cifra(g.flujo)}</span>}
                      </>
                    )}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
      {lamina && (grupos.length < r.periodos || lamina.agrandadas) && (
        <p className="nota-mesa">
          {grupos.length < r.periodos && `Cada pieza junta ${grupos[0]!.hasta} cupones. `}
          {lamina.agrandadas && 'Los cupones chicos van agrandados.'}
        </p>
      )}
    </div>
  );
}
