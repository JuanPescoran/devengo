import { Comprobar } from './Comprobar';
import { Demostracion } from './Demostracion';

export function App() {
  return (
    <>
      <main>
        <Demostracion />
        <Comprobar />
      </main>
      <footer>
        <div className="ancho">
          <p>Sirve para préstamos en soles, al día y con un pago anticipado. Todavía no lee PDF ni fotos.</p>
          <a href="https://github.com/JuanPescoran/devengo">Ver el código</a>
        </div>
      </footer>
    </>
  );
}
