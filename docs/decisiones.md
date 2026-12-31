# Decisiones

| Qué | Por qué | Qué se descartó |
|---|---|---|
| Vite 8, React 19 solo en la pantalla, TypeScript estricto, Vitest 5 | Compilación estática para GitHub Pages; el cálculo se prueba sin navegador | Un marco con servidor: no hay nada que servir |
| `fast-check` en desarrollo | Las propiedades se prueban con muchos casos que nadie escribiría a mano | Solo ejemplos fijos |
| `@vitejs/plugin-react` y los tipos de React en desarrollo | Los necesitan Vite y TypeScript para la pantalla | Configurar JSX a mano |
| Coma flotante, sin librería decimal | Basta para comparar a céntimos y las tasas piden potencias fraccionarias | Aritmética decimal |
| Bisección para TREA y TCEA, hasta agotar la precisión | Con cambio de signo comprobado siempre converge | Newton: puede irse a una raíz falsa |
| Amortización francesa con fórmula cerrada por periodo | Restar cuota menos interés pierde precisión con tasas altas y plazos largos | Acumular periodo a periodo |
| El último periodo amortiza el saldo que queda | El saldo termina en 0 exacto | Dejar residuos de redondeo |
| Tasas y porcentajes entran como `5` para 5 % | Toda la entrada usa la misma unidad que el enunciado de clase | Mezclar fracciones y porcentajes |
| Colocación opcional, igual al precio | Permite resolver un ejercicio que no la da | Suponer 100 % |
| Sin periodos irregulares | Cada convención de cupón corto o largo da otro número | Elegir una sin decirlo |
| Vencimiento a fin de mes: pagos a fin de mes, o en el día 28, 29 o 30 si así calza la emisión | Los dos calendarios existen y la emisión dice cuál es; si calzan ambos gana el fin de mes | Exigir siempre fin de mes |
| 30E/360 con base 360 | Regla corta: solo recorta el día 31. Un periodo que cierra a fin de febrero cuenta menos de 180 días | La variante estadounidense de 30/360 |
| `comprobar` devuelve todas las causas que calzan | Una columna puede no alcanzar para distinguirlas | Elegir la más probable |
| Columna en negativo se compara sin signo, y se avisa | `PAGO` de Excel devuelve la cuota en negativo | Marcarla como desvío |
| Cada cupón es un cuadrado de área proporcional a su pago, con la parte encendida proporcional a su valor presente | Toda la luz junta es el precio y se ve de un vistazo | Una tira horizontal (los cupones chicos casi desaparecen) y una sola columna (dejan de ser cupones). Propuesta de Claude |
| Un tamaño mínimo para tocar, con aviso cuando se usa | Un cupón de 8 píxeles no se puede tocar | Área exacta sin poder tocarlo |
| Más de 48 periodos se juntan en la lámina | Hasta 1200 piezas no se distinguen | Desplazar de lado |
| Cuadrados en DOM con CSS, sin motor gráfico | Cada cupón es un botón con teclado y lector de pantalla | Canvas o WebGL |
| `@fontsource-variable/fraunces` e `instrument-sans` | Letras dentro del repositorio, con licencia libre, sin internet | La letra del sistema |
| `Content-Security-Policy` solo en la versión compilada | El servidor de desarrollo de Vite inyecta código en línea | Permitir `unsafe-inline` |
| El recorrido con Playwright queda fuera de CI | Tendría que descargar un navegador en cada ejecución | Agregarlo al flujo |
| Una lámpara que va al cupón desviado | El momento fuerte se ve: la luz viaja hasta tu error | Solo un resplandor sin objeto. Propuesta de Claude |
| La coma con tres cifras detrás se lee como miles (`1,000` es mil) | Es el formato de Excel en Perú y no se puede distinguir de una coma decimal | Rechazar toda coma sin punto, (lo propuso la revisión): también rechazaría `1,000` |
| El divisor de la fracción son los días 30E/360 del periodo, aunque no sean 360 / f | La revisión señaló que la víspera de un pago el 31 ya da fracción 1. Es propio de 30E/360; dividir entre 180 puede dar fracciones mayores que 1 | Divisor fijo 360 / f |
| `comprobar` avisa del error típico que calza mejor aun dentro de la tolerancia, salvo que el redondeo del alumno ya explique la diferencia | Con nominales chicos el error cabe en la tolerancia; pero 1.0046 escrito como 1.00 es una cuenta correcta, y así no se acusa. Lo encontró la prueba con casos al azar en CI | Callar siempre, marcarlo como desvío, o acusar a quien redondeó bien |
| El cupón grande lleva impreso cupón, principal, lo que paga y lo que vale hoy | Sin eso era un bloque vacío | Dejar solo el monto. Pedido del encargo |
| En computadora, una tabla corta del flujo bajo el botón | Llena el hueco y muestra que el precio es la suma | La cuenta del cupón fija al costado, que ya abre al tocar |
| En un celular, los cupones chicos van en fila y miden unos 30 px | Así el cupón grande tiene sitio para lo impreso | Botones de 44 px en dos filas |
| Cifras con coma de miles, y la coma de miles se acepta al escribir | Así se escriben en el Perú | Rechazarla en el formulario |

## Préstamos: comprobar un pago anticipado

La pregunta nueva es «adelanté plata a mi préstamo, ¿el banco lo aplicó bien?». Vive en `src/prestamo/` y no toca la calculadora de bonos.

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
