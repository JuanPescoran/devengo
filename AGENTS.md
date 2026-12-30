# Devengo

Autonomía: 1

## Comandos

- `npm ci` instala con candado.
- `npm run pruebas`, `npm run tipos`, `npm run compilar`: todo tiene que pasar.
- `npm run dev` abre la pantalla.
- `python pruebas/recorrido.py` recorre la versión compilada. Pide Playwright con Chromium; no corre en CI.

## Mapa

- `src/nucleo/` cálculo puro. Se importa desde `index.ts`.
- `src/prestamo/` cálculo puro de préstamos: leer un cronograma y comprobar un pago anticipado. Todavía no tiene pantalla.
- `src/pantalla/` React. No calcula bonos: llama al núcleo.
- `src/pantalla/disposicion.ts` acomoda los cupones; `formulario.ts` convierte lo escrito en un caso; `veredicto.ts` titula la comparación.
- `pruebas/` Vitest, `fast-check` y el recorrido.
- `docs/decisiones.md` por qué está así.

## Reglas

- El núcleo no usa pantalla, red, reloj ni azar.
- Español de Perú. Identificadores sin ñ ni tildes. Cifras con punto decimal y coma de miles.
- Los mensajes no nombran campos internos: usa `nombres.ts`.
- Sin comentarios, salvo documentación de funciones públicas.
- Una entrada mala lanza `ErrorDeEntrada` con el campo y cómo corregirlo.
- Un error típico nuevo lleva su prueba y su línea en «Límites» del README.
- Nada de `dangerouslySetInnerHTML` ni recursos de internet: la compilación lleva `Content-Security-Policy`.
- Una dependencia nueva se justifica en `docs/decisiones.md`.
