import { useEffect, useMemo, useRef, useState } from 'react';
import { soles as conEspacio } from 'domino-calculo';
import { DEL_BANCO, malAplicado, meses, N, pendientes, planear, PORTE } from './ejemplo';
import { junto, mesDe, redondo } from './fechas';
import { LEMA } from './nombre';
import { Marca } from './Marca';
import { Tablero } from './Tablero';
import type { Vista } from './fichas/tablero';

const soles = (x: number) => redondo(junto(conEspacio(x)));
const [INVITADA, ESPERA] = [20, 5200];
const RESOLUCION = 'https://img.lpderecho.pe/wp-content/uploads/2026/01/Resolucion-3129-2025-SPC-Indecopi-LPDerecho.pdf';
const NOTICIA = 'https://www.peru-retail.com/indecopi-multo-bcp-por-no-aceptar-pagos-anticipados-de-deudas/';

/** La portada y los tres pasos: empujar fichas, ver lo que se queda el banco y ver un pago mal aplicado. */
export function Demostracion() {
  const [quedan, setQuedan] = useState<number | null>(null);
  const [tocado, setTocado] = useState(false);
  const [paso, setPaso] = useState(0);
  const cabeza = useRef<HTMLElement>(null);
  const recorrido = useRef<HTMLElement>(null);
  const pasos = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const mide = new ResizeObserver(() => recorrido.current?.style.setProperty('--cabeza', `${cabeza.current!.offsetHeight}px`));
    mide.observe(cabeza.current!);
    const ojo = new IntersectionObserver((vistos) => vistos.forEach((v) => v.isIntersecting && setPaso(Number((v.target as HTMLElement).dataset.paso))), { rootMargin: '-64% 0px -35% 0px' });
    for (const p of pasos.current!.children) ojo.observe(p);
    return () => {
      mide.disconnect();
      ojo.disconnect();
    };
  }, []);
  useEffect(() => {
    if (tocado) return;
    const t = setTimeout(() => setQuedan(INVITADA), ESPERA);
    return () => clearTimeout(t);
  }, [tocado]);

  const plan = useMemo(() => (quedan === null ? null : planear(quedan)), [quedan]);
  const mal = useMemo(() => malAplicado(quedan), [quedan]);
  const vista = useMemo<Vista>(() => {
    const debenQuedar = paso === 2 ? mal.plan.quedan : (quedan ?? N);
    const porte = plan ? plan.porte : PORTE;
    const siguen = paso === 2 ? mal.cuotas.length : debenQuedar;
    return {
      fichas: pendientes.map((_, i) => ({ cae: i >= siguen, mal: i >= debenQuedar && i < siguen, banco: (paso === 1 && porte[i]) || 0 })),
      paga: debenQuedar < N,
      invita: tocado || quedan !== null || paso !== 0 ? null : INVITADA,
    };
  }, [quedan, paso, mal, plan, tocado]);

  const mueve = (nuevo: number) => {
    setTocado(true);
    setQuedan(nuevo >= N ? null : Math.max(0, nuevo));
  };
  const alTocar = (ficha: number, arrastra: boolean) => mueve(arrastra || ficha < (quedan ?? N) ? ficha : ficha + 1);
  const rojo = plan ? DEL_BANCO - plan.ahorro : DEL_BANCO;

  return (
    <section className="recorrido" ref={recorrido}>
      <div className="mesa"><Tablero meses={meses} vista={vista} alTocar={alTocar} invitacion="Empújala" /></div>
      <header className="cabeza" ref={cabeza}>
        <div className="barra"><Marca /><a href="#comprobar">Comprobar mi pago</a></div>
        <h1>Tumbaste cuotas. <br />¿Cuántas siguen en pie?</h1>
        <p>{LEMA}</p>
      </header>
      <div className="pasos" ref={pasos}>
        <article data-paso="0">
          <div aria-live="polite">
            {plan ? (
              <>
                <h2>{plan.quedan ? <>Con {soles(plan.monto)} tumbas {N - plan.quedan} {N - plan.quedan === 1 ? 'cuota' : 'cuotas'}</> : <>Con {soles(plan.monto)} no debes nada más</>}</h2>
                <p>{plan.fin ? `Terminas en ${mesDe(plan.fin)} y no en ${mesDe(pendientes.at(-1)!.fecha)}. ` : ''}Te ahorras {soles(plan.ahorro)}.</p>
                {plan.esAdelanto && <p className="ojo">Son menos de dos cuotas. Pide por escrito que sea «pago anticipado», o el banco puede tomarlo como adelanto y no bajar tus intereses.</p>}
              </>
            ) : (
              <>
                <h2>Empuja una ficha</h2>
                <p>Cada una es una cuota que falta. Desde la que empujes, caen todas las que siguen.</p>
              </>
            )}
          </div>
          <div className="mandos">
            <button type="button" onClick={() => mueve((quedan ?? N) - 1)} disabled={quedan === 0}>Tumbar una más</button>
            <button type="button" onClick={() => mueve((quedan ?? N) + 1)} disabled={quedan === null}>Levantar una</button>
          </div>
          <small>Ejemplo: S/&nbsp;8,000 a 36 meses, TEA 15.94&nbsp;%, con 6 cuotas pagadas.</small>
        </article>
        <article data-paso="1">
          <h2>Lo rojo se lo queda el banco</h2>
          <p>De cada cuota, esa parte es interés y seguro. No baja tu deuda.</p>
          <p className="cifra"><b>{soles(rojo)}</b> {plan ? `si adelantas ${soles(plan.monto)}. Sin adelantar serían ${soles(DEL_BANCO)}.` : 'si no adelantas nada.'}</p>
          <p>{plan ? 'Empuja más fichas y baja otra vez.' : 'Empuja una ficha y mira cuánto baja.'}</p>
        </article>
        <article data-paso="2">
          <h2>Y a veces el banco las vuelve a parar</h2>
          <p>Mandas {soles(mal.plan.monto)} para bajar tu deuda y una parte se va a intereses. Las {mal.cuotas.length - mal.plan.quedan} fichas rojas debían caer: pagarías cerca de {soles(mal.deMas)} de más.</p>
          <blockquote>
            <p>Tacna, 2023. Una clienta pagó S/&nbsp;35,383.59 para bajar su deuda. S/&nbsp;18,801.20 se fueron a intereses, seguros y portes. Indecopi le dio la razón.</p>
            <a href={RESOLUCION} target="_blank" rel="noreferrer">Leer la resolución</a>
          </blockquote>
          <blockquote>
            <p>Entre julio y setiembre de 2015 le pasó a 32 clientes de un banco, según Indecopi. El banco dijo que lo llevaría al Poder Judicial.</p>
            <a href={NOTICIA} target="_blank" rel="noreferrer">Leer la noticia</a>
          </blockquote>
        </article>
      </div>
    </section>
  );
}
