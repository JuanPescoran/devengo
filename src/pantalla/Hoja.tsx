import { useEffect, useRef, type ReactNode } from 'react';

export function Hoja({ titulo, alCerrar, children }: { titulo: string; alCerrar: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialogo = ref.current!;
    if (!dialogo.open) dialogo.showModal();
    return () => dialogo.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className="hoja"
      aria-labelledby="titulo-hoja"
      onCancel={(e) => {
        e.preventDefault();
        alCerrar();
      }}
      onClick={(e) => {
        if (e.target === ref.current) alCerrar();
      }}
    >
      <div className="hoja-dentro">
        <header>
          <h2 id="titulo-hoja">{titulo}</h2>
          <button type="button" className="cerrar" onClick={alCerrar}>
            Cerrar
          </button>
        </header>
        {children}
      </div>
    </dialog>
  );
}
