import { CAPITALIZACIONES, PAGOS_POR_ANIO, type ErrorDeEntrada } from '../nucleo';
import type { Campos, CamposTasa } from './formulario';

type Cambio = (c: Partial<Campos>) => void;

function Texto({ id, nombre, valor, error, alCambiar, pista }: { id: string; nombre: string; valor: string; error: ErrorDeEntrada | null; alCambiar: (v: string) => void; pista?: string }) {
  const malo = error?.campo === id;
  return (
    <label>
      {nombre}
      <input type="text" inputMode="decimal" autoComplete="off" value={valor} placeholder={pista} aria-invalid={malo} aria-describedby={malo ? 'error-bono' : undefined} onChange={(e) => alCambiar(e.target.value)} />
    </label>
  );
}

function Opciones({ nombre, valor, opciones, alCambiar }: { nombre: string; valor: string; opciones: (readonly [string, string])[]; alCambiar: (v: string) => void }) {
  return (
    <label>
      {nombre}
      <select value={valor} onChange={(e) => alCambiar(e.target.value)}>
        {opciones.map(([v, t]) => (
          <option key={v} value={v}>
            {t}
          </option>
        ))}
      </select>
    </label>
  );
}

function Tasa({ id, nombre, tasa, error, alCambiar }: { id: string; nombre: string; tasa: CamposTasa; error: ErrorDeEntrada | null; alCambiar: (t: CamposTasa) => void }) {
  return (
    <fieldset>
      <legend>{nombre}</legend>
      <Texto id={`${id}.pct`} nombre="Porcentaje anual" valor={tasa.pct} error={error} alCambiar={(pct) => alCambiar({ ...tasa, pct })} />
      <Opciones nombre="Tipo de tasa" valor={tasa.tipo} opciones={[['efectiva', 'Efectiva'], ['nominal', 'Nominal']]} alCambiar={(v) => alCambiar({ ...tasa, tipo: v as CamposTasa['tipo'] })} />
      {tasa.tipo === 'nominal' && (
        <Opciones nombre="Capitalización" valor={tasa.capitalizacion} opciones={Object.keys(CAPITALIZACIONES).map((c) => [c, c] as const)} alCambiar={(v) => alCambiar({ ...tasa, capitalizacion: v as CamposTasa['capitalizacion'] })} />
      )}
    </fieldset>
  );
}

export function Formulario({ campos: c, error, alCambiar, alEnviar, alVaciar, alEjemplo }: { campos: Campos; error: ErrorDeEntrada | null; alCambiar: Cambio; alEnviar: () => void; alVaciar: () => void; alEjemplo: () => void }) {
  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        alEnviar();
      }}
    >
      <div className="grupos">
        <fieldset>
          <legend>El bono</legend>
          <Texto id="nominal" nombre="Valor nominal" valor={c.nominal} error={error} alCambiar={(nominal) => alCambiar({ nominal })} />
          <Opciones nombre="Plazo" valor={c.modoPlazo} opciones={[['anios', 'En años'], ['fechas', 'Con fechas']]} alCambiar={(v) => alCambiar({ modoPlazo: v as Campos['modoPlazo'] })} />
          {c.modoPlazo === 'anios' ? (
            <Texto id="plazo.anios" nombre="Años" valor={c.anios} error={error} alCambiar={(anios) => alCambiar({ anios })} />
          ) : (
            <>
              <label>
                Emisión
                <input type="date" value={c.emision} aria-invalid={error?.campo === 'plazo.emision'} onChange={(e) => alCambiar({ emision: e.target.value })} />
              </label>
              <label>
                Vencimiento
                <input type="date" value={c.vencimiento} aria-invalid={error?.campo === 'plazo.vencimiento'} onChange={(e) => alCambiar({ vencimiento: e.target.value })} />
              </label>
              <label>
                Fecha de valuación (opcional)
                <input type="date" value={c.fechaValuacion} aria-invalid={error?.campo === 'fechaValuacion'} onChange={(e) => alCambiar({ fechaValuacion: e.target.value })} />
              </label>
            </>
          )}
          <Opciones nombre="Pagos por año" valor={c.pagosPorAnio} opciones={PAGOS_POR_ANIO.map((p) => [String(p), String(p)] as const)} alCambiar={(pagosPorAnio) => alCambiar({ pagosPorAnio })} />
          <Opciones nombre="Método" valor={c.metodo} opciones={[['bullet', 'Bullet (todo al final)'], ['frances', 'Francés (cuota fija)'], ['aleman', 'Alemán (amortización fija)']]} alCambiar={(v) => alCambiar({ metodo: v as Campos['metodo'] })} />
        </fieldset>
        <Tasa id="cupon" nombre="Tasa cupón" tasa={c.cupon} error={error} alCambiar={(cupon) => alCambiar({ cupon })} />
        <Tasa id="mercado" nombre="Tasa de mercado" tasa={c.mercado} error={error} alCambiar={(mercado) => alCambiar({ mercado })} />
        <fieldset>
          <legend>Gracia, colocación y prima</legend>
          <Opciones nombre="Gracia inicial" valor={c.graciaTipo} opciones={[['ninguna', 'Sin gracia'], ['total', 'Total'], ['parcial', 'Parcial']]} alCambiar={(v) => alCambiar({ graciaTipo: v as Campos['graciaTipo'] })} />
          {c.graciaTipo !== 'ninguna' && <Texto id="gracia.periodos" nombre="Periodos de gracia" valor={c.graciaPeriodos} error={error} alCambiar={(graciaPeriodos) => alCambiar({ graciaPeriodos })} />}
          <Texto id="colocacionPct" nombre="Colocación, % del nominal" pista="al precio" valor={c.colocacion} error={error} alCambiar={(colocacion) => alCambiar({ colocacion })} />
          <Texto id="primaPct" nombre="Prima al vencimiento, %" pista="0" valor={c.prima} error={error} alCambiar={(prima) => alCambiar({ prima })} />
          <Opciones nombre="Base de días" valor={c.baseDias} opciones={[['360', '360'], ['365', '365']]} alCambiar={(v) => alCambiar({ baseDias: v as Campos['baseDias'] })} />
        </fieldset>
        <fieldset>
          <legend>Costos, % del nominal</legend>
          {c.costos.length === 0 && <p className="nota">Sin costos: TREA y TCEA salen solo del precio de colocación.</p>}
          {c.costos.map((costo, i) => (
            <div className="costo" key={i}>
              <Texto id={`costos[${i}].pct`} nombre={`Costo ${i + 1}`} valor={costo.pct} error={error} alCambiar={(pct) => alCambiar({ costos: c.costos.map((x, j) => (j === i ? { ...x, pct } : x)) })} />
              <Opciones nombre="Lo paga" valor={costo.paga} opciones={[['emisor', 'Emisor'], ['bonista', 'Bonista']]} alCambiar={(paga) => alCambiar({ costos: c.costos.map((x, j) => (j === i ? { ...x, paga: paga as 'emisor' } : x)) })} />
              <button type="button" aria-label={`Quitar el costo ${i + 1}`} onClick={() => alCambiar({ costos: c.costos.filter((_, j) => j !== i) })}>
                Quitar
              </button>
            </div>
          ))}
          <button type="button" onClick={() => alCambiar({ costos: [...c.costos, { pct: '', paga: 'emisor' }] })}>
            Agregar un costo
          </button>
        </fieldset>
      </div>
      {error && (
        <p className="error" role="alert" id="error-bono">
          {error.message}
        </p>
      )}
      <div className="botones">
        <button type="submit" className="principal">
          Calcular este bono
        </button>
        <button type="button" onClick={alVaciar}>
          Vaciar
        </button>
        <button type="button" onClick={alEjemplo}>
          Volver al ejemplo
        </button>
      </div>
    </form>
  );
}
