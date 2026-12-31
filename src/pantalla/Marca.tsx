import { NOMBRE } from './nombre';

/** Una ficha en pie y otra que ya cae. */
export function Signo() {
  return (
    <svg className="signo" viewBox="2 4 30 23" aria-hidden="true">
      {(['', 'rotate(38 17 25.500)'] as const).map((giro, k) => (
        <g key={giro} transform={giro || undefined}>
          <rect x={k ? 14.5 : 4.5} y="6.500" width="8.500" height="19" rx="2" fill={k ? '#ff6a5c' : 'currentColor'} />
          <g fill="var(--fondo)">
            <circle cx={k ? 18.75 : 8.75} cy="11" r="1.500" />
            <rect x={k ? 16.3 : 6.3} y="15.400" width="4.900" height="1.200" rx=".6" />
            <circle cx={k ? 18.75 : 8.75} cy="21" r="1.500" />
          </g>
        </g>
      ))}
    </svg>
  );
}

/** El nombre con una ficha tumbada en lugar de la tilde. */
export function Marca() {
  return (
    <span className="marca" role="img" aria-label={NOMBRE}>
      <Signo />
      <span aria-hidden="true">
        Domin<span className="o">o<svg viewBox="0 0 20 11"><rect x="1.500" y="1.500" width="17" height="8" rx="2" transform="rotate(-24 10 5.500)" fill="currentColor" /></svg></span>
      </span>
    </span>
  );
}
