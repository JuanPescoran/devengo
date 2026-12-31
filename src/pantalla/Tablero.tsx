import { useEffect, useRef, useState } from 'react';
import type { crearTablero, Vista } from './tablero/tablero';

interface Props {
  meses: (number | null)[];
  vista: Vista;
  alTocar?: (ficha: number, arrastra: boolean) => void;
  invitacion?: string;
}

/** Monta el tablero 3D cuando la página ya se ve. Si no hay WebGL, los botones y textos siguen sirviendo. */
export function Tablero({ meses, vista, alTocar, invitacion }: Props) {
  const lienzo = useRef<HTMLCanvasElement>(null);
  const hueco = useRef<HTMLDivElement>(null);
  const motor = useRef<ReturnType<typeof crearTablero> | null>(null);
  const actual = useRef({ vista, alTocar });
  actual.current = { vista, alTocar };
  const [sitio, setSitio] = useState<{ left: number; top: number } | null>(null);
  const [falla, setFalla] = useState(false);

  useEffect(() => {
    let montado = true;
    Promise.all([import('./tablero/tablero'), document.fonts.load('800 104px Gabarito')])
      .then(([{ crearTablero }]) => {
        if (!montado || !lienzo.current || !hueco.current) return;
        motor.current = crearTablero({
          lienzo: lienzo.current,
          hueco: hueco.current,
          meses,
          alTocar: actual.current.alTocar && ((ficha, arrastra) => actual.current.alTocar?.(ficha, arrastra)),
          alInvitar: (left, top) => setSitio({ left, top }),
        });
        motor.current.pon(actual.current.vista);
      })
      .catch(() => montado && setFalla(true));
    return () => {
      montado = false;
      motor.current?.quita();
      motor.current = null;
    };
  }, [meses]);
  useEffect(() => motor.current?.pon(vista), [vista]);

  return (
    <>
      <canvas ref={lienzo} aria-hidden="true" />
      <div ref={hueco} className="hueco" />
      {invitacion && sitio && vista.invita !== null && <span className="invita" style={sitio} aria-hidden="true">{invitacion}</span>}
      {falla && <p className="sin3d">Tu navegador no pudo dibujar las fichas. Lo demás funciona igual.</p>}
    </>
  );
}
