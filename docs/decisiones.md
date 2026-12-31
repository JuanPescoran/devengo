# Decisiones

Qué se eligió, por qué y qué se dejó de lado. Este repositorio empezó como una calculadora de bonos; esa versión quedó en la historia, antes de «Pantalla de Dominó».

Las del cálculo están en [domino-calculo](https://github.com/JuanPescoran/domino-calculo/blob/main/docs/decisiones.md).

## Pantalla

| Decisión | Por qué | Qué se descartó |
|---|---|---|
| Cada cuota es una ficha de dominó, y los puntos suman el mes en que vence | «Tumbar cuotas» ya se dice así, y lo que falta por pagar se ve de un vistazo | Un almanaque que pierde hojas; quedó como segunda idea |
| Se empuja la ficha con el dedo y la app dice cuánto cuesta | Contesta «¿cuánto necesito para terminar en tal mes?», que es lo que uno se pregunta. Pedido de Juan: una barra deslizante era demasiado común | Una barra para elegir el monto |
| Dos botones hacen lo mismo que el dedo | Con teclado o lector de pantalla no se puede empujar una ficha | Solo el 3D |
| La parte roja de cada ficha es lo que se queda el banco | Muestra lo que cuesta no adelantar sin una sola tabla | Un gráfico de barras |
| El resultado se enseña como la hoja del banco corregida con lapicero rojo | Las fichas dicen cuántas cuotas; la hoja dice qué cifra reclamar | Solo las fichas |
| El pago mal aplicado del ejemplo usa la proporción de un caso real: S/ 16,582.39 de S/ 35,383.59 | Así el ejemplo no exagera. Sale de la [Resolución 3129-2025/SPC de Indecopi](https://img.lpderecho.pe/wp-content/uploads/2026/01/Resolucion-3129-2025-SPC-Indecopi-LPDerecho.pdf) | Una proporción inventada |
| La página no nombra a los bancos sancionados | La herramienta es para revisar cualquier préstamo. Quien quiera el nombre abre la fuente | Nombrarlos en el texto |
| Con más de 40 cuotas, cada ficha junta varias y se dice | Un crédito de 20 años son 240 fichas de un píxel | Desplazar de lado |
| `three` 0.188, cargado después de que la página ya se ve | Las fichas tienen que caer, chocar y dar sombra. Pesa 143 KB comprimido y no frena el texto | Imágenes calculadas antes: no servirían para el préstamo de cada quien |
| Solo se dibuja mientras algo se mueve | No gasta batería con la página quieta | Dibujar siempre |
| `@fontsource/gabarito` y `gochi-hand` | Letras dentro del repositorio, con licencia libre, sin internet | La letra del sistema |
| `Content-Security-Policy` solo en la versión compilada | El servidor de desarrollo de Vite inyecta código en línea | Permitir `unsafe-inline` |
| El cálculo vive en otro repositorio y llega como paquete, con versión y huella | Decisión de Juan: cada parte, un repositorio. La pantalla cambia sin tocar el cálculo, y al revés | Todo en un repositorio con carpetas separadas |
| `.npmrc` permite paquetes de una dirección, solo los que se piden directamente | npm 12 los bloquea de fábrica. El cálculo viene de Releases y el candado rechaza un archivo distinto | Permitir cualquiera, también los que traigan otras librerías |
| El recorrido con Playwright queda fuera de CI | Tendría que descargar un navegador en cada ejecución | Agregarlo al flujo |
