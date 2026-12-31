import '@fontsource/gabarito/latin-400.css';
import '@fontsource/gabarito/latin-700.css';
import '@fontsource/gabarito/latin-800.css';
import '@fontsource/gochi-hand/latin-400.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import './estilos.css';

createRoot(document.getElementById('raiz')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
