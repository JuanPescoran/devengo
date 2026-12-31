# Dominó

Autonomía: 1

## Comandos

- `npm ci` instala con candado.
- `npm run pruebas`, `npm run tipos`, `npm run compilar`: todo tiene que pasar.
- `npm run dev` abre la pantalla.
- `python pruebas/recorrido.py` recorre la versión compilada. Pide Playwright con Chromium; no corre en CI.

## Mapa

- `src/prestamo/` cálculo puro. Se importa desde `index.ts`.
- `src/pantalla/` React. No calcula préstamos: llama a `src/prestamo/`.
- `src/pantalla/fichas/` las fichas en 3D. `tablero.ts` recibe qué ficha cae y cuál está mal; no sabe de préstamos.
- `src/pantalla/ejemplo.ts` el préstamo de la portada. `nombre.ts` el nombre.
- `pruebas/` Vitest, `fast-check` y el recorrido. `pruebas/prestamo/bancos/` cronogramas publicados por bancos.
- `docs/decisiones.md` por qué está así. `docs/medicion.md` lo escribe una prueba.

## Reglas

- El cálculo no usa pantalla, red, reloj, azar ni librerías. La pantalla lo importa solo desde `../prestamo`. `pruebas/limites.test.ts` lo comprueba.
- Español de Perú. Identificadores sin ñ ni tildes. Cifras con punto decimal y coma de miles.
- Sin comentarios, salvo documentación de funciones públicas.
- Una entrada mala lanza `ErrorDeEntrada` con el campo y cómo corregirlo.
- La duda va a favor del banco: no se acusa sin poder sostenerlo.
- Nada de `dangerouslySetInnerHTML` ni recursos de internet: la compilación lleva `Content-Security-Policy`.
- Una dependencia nueva se justifica en `docs/decisiones.md`.
- Un cronograma de una persona real no entra al repositorio, ni sin nombre.
- Dos archivos no se distinguen solo por una mayúscula: en Windows son el mismo.
- Los PR apuntan a `main`, también cuando uno sigue a otro.
