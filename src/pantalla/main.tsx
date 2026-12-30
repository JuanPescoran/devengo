import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { EJEMPLO, explicar, resolver, type Indicador } from '../nucleo';

const resultado = resolver(EJEMPLO);
const indicadores: Indicador[] = ['precio', 'dmac', 'dmod', 'convexidad', 'trea', 'tcea'];
const texto = indicadores
  .map((que) => {
    const e = explicar(resultado, que);
    return `${que}: ${e.resultado.toFixed(4)} ${e.unidad}\n  ${e.formula}\n  ${e.sustitucion}`;
  })
  .join('\n\n');

createRoot(document.getElementById('raiz')!).render(
  <StrictMode>
    <main>
      <h1>Devengo</h1>
      <pre style={{ whiteSpace: 'pre-wrap' }}>{texto}</pre>
    </main>
  </StrictMode>,
);
