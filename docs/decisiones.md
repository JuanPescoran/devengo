# Decisiones

Qué se eligió, por qué y qué se dejó de lado. Este repositorio empezó como una calculadora de bonos; esa versión quedó en la historia, antes de «Pantalla de Dominó».

## Préstamos: comprobar un pago anticipado

La pregunta es «adelanté plata a mi préstamo, ¿el banco lo aplicó bien?». Vive en `src/prestamo/`.

| Decisión | Por qué | Qué se descartó |
|---|---|---|
| El lector reconoce cada columna por la cuenta, no por su título | Cada banco le pone otro nombre y al copiar de un PDF el título se pierde. Capital y saldo forman una cadena; el interés es el que da una tasa constante | Una lista de nombres por banco |
| Los ejemplos que publican los bancos son los datos de prueba | Son cronogramas reales de forma y no tienen datos de nadie | Pedir cronogramas de personas para probar |
| Una fila que no se pudo leer se devuelve aparte | Callarla daría un veredicto con cuotas de menos | Ignorarla o detener todo |
| Una cuota cuyas cifras no suman, o cuyo saldo no baja lo que dice el capital, se marca como mal copiada | El sistema de un banco no imprime eso. Sirve para no culpar al banco de un error al copiar, y servirá igual si una foto se lee con IA | Tratarla como error del banco |
| El segundo cronograma prueba primero el orden de columnas del primero | Con dos o tres cuotas no se distingue el interés del seguro, y el seguro acababa acusando al banco. Lo encontró la medición con préstamos nuevos | Pedir un mínimo de cuotas |
| La tasa sale del propio cronograma | Nadie la sabe de memoria y la del aviso no siempre es la del préstamo. En los cinco ejemplos sale la que publica el banco, con dos decimales | Pedirla en un formulario |
| Se prueban dos formas de contar el interés, por días y por mes, y gana la que falla en menos cuotas | Con la mediana del error, una tasa alta contada por días parecía contada por mes: los meses de 31 días la engañaban | Suponer siempre días |
| El capital esperado es un rango: entre cobrar solo el interés y cobrar además los seguros y comisiones del mes | Los bancos no coinciden: Ripley no descuenta nada más, BBVA cobra el seguro por días y Caja Paita el mes completo | Elegir una forma y acusar a los demás |
| Un pago de hasta dos cuotas, contando la del mes, se trata como posible adelanto | Es la regla del [artículo 29 del reglamento de la SBS](https://www.bn.com.pe/transparenciabn/transparencia-financiera/Res-SBS-3274-2017-Reglamento-Gestion-Conducta-Mercado.pdf) | Exigir siempre que baje la deuda |
| La comparación usa el capital mínimo del rango y un margen de S/ 1 | Así la duda va a favor del banco: lo que se marca se puede sostener en un reclamo | Usar el capital máximo y acusar por centavos |
| El banco puede tomar el pago como si incluyera la cuota de ese mes, o no | Caja Paita y Caja Tacna saltan esa cuota y BBVA no. Se prueban los dos caminos y vale el que más se acerca | Suponer uno |
| Si nadie preguntó qué reducir, corresponde reducir el número de cuotas | Lo dice el artículo 29 | Dejarlo sin veredicto |
| No hay texto de reclamo si una cifra parece mal copiada, o si lo que falta es casi una cuota | Lo segundo pasa cuando la persona escribe el pago sin restar la cuota del mes. Un reclamo equivocado le hace perder tiempo y razón | Redactarlo con una advertencia |
| El código decide y no hay IA en esta parte | Es una cuenta con una sola respuesta. La IA solo haría falta para leer una foto, y estas mismas pruebas de suma dirían si leyó bien | Preguntarle a un modelo si el banco cobró bien |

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
| Un solo repositorio, con el cálculo y la pantalla separados por dentro. `pruebas/limites.test.ts` falla si uno se mete en el otro | No hay servidor: todo corre en el navegador, y por eso nada sale del equipo. Se separa en otro repositorio cuando exista un servidor o cuando otra aplicación necesite `src/prestamo/` | Un repositorio para el cálculo y otro para la pantalla desde hoy: cada cambio pediría dos PR y una versión publicada en el medio |
| El recorrido con Playwright queda fuera de CI | Tendría que descargar un navegador en cada ejecución | Agregarlo al flujo |
