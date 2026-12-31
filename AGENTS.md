# Dominó

Autonomía: 1

## Comandos

- `npm ci` instala con candado.
- `npm run pruebas`, `npm run tipos`, `npm run compilar`: todo tiene que pasar.
- `npm run dev` abre la pantalla.
- `python pruebas/recorrido.py` recorre la versión compilada. Pide Playwright con Chromium; no corre en CI.

## Mapa

- El cálculo está en [domino-calculo](https://github.com/JuanPescoran/domino-calculo) y llega como paquete. Si falla una cuenta, se arregla allá.
- `src/pantalla/` React. No calcula préstamos: llama a `domino-calculo`.
- `src/pantalla/fichas/` las fichas en 3D. `tablero.ts` recibe qué ficha cae y cuál está mal; no sabe de préstamos.
- `src/pantalla/ejemplo.ts` el préstamo de la portada. `nombre.ts` el nombre.
- `pruebas/` Vitest y el recorrido.
- `docs/decisiones.md` por qué está así.

## Reglas

- Una versión nueva del cálculo: `npm install` con la dirección de su Release. El candado guarda la huella.
- Español de Perú. Identificadores sin ñ ni tildes. Cifras con punto decimal y coma de miles.
- Sin comentarios, salvo documentación de funciones públicas.
- Una entrada mala lanza `ErrorDeEntrada` con el campo y cómo corregirlo.
- La duda va a favor del banco: no se acusa sin poder sostenerlo.
- Nada de `dangerouslySetInnerHTML` ni recursos de internet: la compilación lleva `Content-Security-Policy`.
- Una dependencia nueva se justifica en `docs/decisiones.md`.
- Un cronograma de una persona real no entra al repositorio, ni sin nombre.
- Dos archivos no se distinguen solo por una mayúscula: en Windows son el mismo.
- Los PR apuntan a `main`, también cuando uno sigue a otro.
