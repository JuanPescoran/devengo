# Devengo

Autonomía: 1

## Comandos

- `npm ci` instala con candado.
- `npm run pruebas`, `npm run tipos`, `npm run compilar`: todo tiene que pasar.
- `npm run dev` abre la pantalla.

## Mapa

- `src/nucleo/` cálculo puro. Se importa desde `index.ts`.
- `src/pantalla/` React. No calcula: llama al núcleo.
- `pruebas/` Vitest y `fast-check`.
- `docs/decisiones.md` por qué está así.

## Reglas

- El núcleo no usa pantalla, red, reloj ni azar.
- Español de Perú. Identificadores sin ñ ni tildes.
- Sin comentarios, salvo documentación de funciones públicas.
- Una entrada mala lanza `ErrorDeEntrada` con el campo y cómo corregirlo.
- Un error típico nuevo lleva su prueba y su línea en «Límites» del README.
- Una dependencia nueva se justifica en `docs/decisiones.md`.
