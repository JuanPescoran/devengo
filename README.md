# Devengo

[![CI](https://github.com/JuanPescoran/devengo/actions/workflows/ci.yml/badge.svg)](https://github.com/JuanPescoran/devengo/actions/workflows/ci.yml)

Calculadora de bonos para estudiantes de finanzas en Perú que resolvieron un ejercicio en Excel y no saben en qué fila se equivocaron: cada número enseña su fórmula con los valores puestos, y tu columna se compara periodo por periodo.

Nació de un proyecto universitario en grupo. Esta versión está escrita desde cero.

![La lámpara señala el cupón donde se desvió la columna pegada](docs/captura.png)

[Demo](https://juanpescoran.github.io/devengo/) · **In English:** a bond calculator for finance students. Every figure opens its own formula, and if you paste a column from your spreadsheet it tells you the first period where you went wrong and which common mistake explains it. TypeScript core with no UI dependency, checked against a published US Treasury example, Microsoft's MDURATION example and property-based tests; React for the screen. No server, no accounts.

Cada cupón es un pago: su área es lo que paga y su parte encendida es lo que vale hoy. Los cupones con espacio traen impreso cuánto es cupón, cuánto principal y cuánto vale hoy. Al mover la tasa de mercado, la luz de todos cambia a la vez. Al tocar uno se abre su cuenta. «Comparar con mi Excel» recibe tu columna y señala el cupón donde te desviaste; si todo entra en el margen de redondeo pero un error típico calza mejor, te avisa.

## Cómo probarlo

Necesitas Node 22.12 o superior (la integración continua usa Node 24).

```
npm ci
npm run pruebas
npm run tipos
npm run compilar
npm run dev
```

El recorrido en navegador (360×640 y 1280×800) no corre en la integración continua porque necesita descargar Chromium:

```
pip install playwright
python -m playwright install chromium
npm run compilar
python pruebas/recorrido.py
```

## El cálculo, con un ejemplo

Bono bullet de 1,000, cupón TEA 5 %, mercado TEA 6 %, pagos semestrales durante 5 años.

1. Tasa cupón del semestre: `(1 + 5%)^(1/2) − 1 = 2.469508%`. No es 5 % / 2.
2. Tasa de mercado del semestre: `(1 + 6%)^(1/2) − 1 = 2.956301%`.
3. Cupón: `1,000 × 2.469508% = 24.695077`. En el periodo 10 se pagan 1,024.695077.
4. Precio: `24.695077/1.02956301^1 + 24.695077/1.02956301^2 + … + 1,024.695077/1.02956301^10 = 958.3827`.
5. Duración de Macaulay: `Σ t × VP_t / (precio × 2) = 4.4779` años. Modificada: `4.4779 / 1.02956301 = 4.3493`.
6. Con colocación al 99 %, costos del bonista 0.5 % y del emisor 0.75 %: el bonista paga 995, el emisor recibe 982.5, la TREA es 5.1173 % y la TCEA 5.4138 %.

Si en Excel pusiste 25.00 de interés (5 % / 2), `comprobar` responde que te desvías desde el periodo 1 (va 24.70) y que dividiste la tasa efectiva anual entre 2.

## Qué se puede pedir

| Función | Qué devuelve |
|---|---|
| `resolver(caso)` | Flujo, precio, duraciones, convexidad, TREA, TCEA y, con fechas, precio sucio, interés corrido y precio limpio |
| `explicar(resultado, que)` | Fórmula, fórmula con valores y resultado de una celda o de un indicador |
| `comprobar(caso, columna, valores, tolerancia?)` | Primer periodo que se desvía y qué error típico reproduce tu columna |
| `leerColumna(texto)` | Los números de una columna copiada de Excel |

## Convenciones

- Las tasas, la colocación, la prima y los costos se escriben en porcentaje: `5` es 5 %. Colocación, prima y costos son porcentaje del nominal.
- Sin `colocacionPct`, el bono se coloca al precio de mercado calculado.
- La duración modificada es la sensibilidad a la tasa de mercado nominal anual capitalizable en cada pago: `Dmac / (1 + tasa del periodo)`. Es la misma convención de `MDURATION` en Excel.
- En la gracia total el interés se suma al saldo; en la parcial se paga. La prima se paga en el último periodo, sobre el nominal.
- Con fechas, los pagos se cuentan hacia atrás desde el vencimiento. Si el vencimiento es fin de mes, caen en fin de mes; si la emisión muestra que el calendario es de los días 28, 29 o 30, se respeta ese día.
- La fracción de periodo usa 30E/360 con base 360 (solo recorta el día 31) y días de calendario con base 365. El divisor son los días del periodo contados así, no 360 entre los pagos por año: en calendarios de fin de mes puede ser 178 o 182, y con pago el 31 la víspera (día 30) ya cuenta el cupón entero. El interés corrido es lineal sobre el cupón que se pagará; en gracia total es 0.

## Cómo se comprobó

| Caso | Resultado | Fuente |
|---|---|---|
| Cupón 8.75 %, mercado 8.84 %, nominales semestrales, 30 años, base 100 | precio 99.057893 | [31 CFR 356, apéndice B](https://www.law.cornell.edu/cfr/text/31/appendix-B_to_part_356) |
| Cupón 8 %, rendimiento 9 %, semestral, 2008 a 2016 | duración modificada 5.736 | [MDURATION, Microsoft](https://support.microsoft.com/en-us/office/mduration-function-b3786a69-4f20-469a-94ad-33e5b90a763c) |
| El ejemplo de arriba, bullet | 958.3827, 4.4779, 4.3493 y convexidad 22.3658 | Valores de referencia fijados antes de programar |
| El mismo, francés | cuota 114.08, precio 975.29, Dmac 2.63 | Igual |
| Mensual, 60 periodos | TREA y TCEA con residuo menor a 1e-8 | Recalculadas en la prueba con la fórmula cerrada y el método de la secante |

Además, con casos generados al azar (`fast-check`): el saldo termina en 0, se amortiza todo el principal capitalizado, con cupón igual a mercado y sin prima el precio es el nominal, el precio baja si sube el mercado, la duración modificada y la convexidad coinciden con derivadas numéricas, y el valor presente a la TREA y la TCEA devuelve el monto inicial. Otra prueba evalúa las fórmulas con valores de `explicar` y verifica que den el resultado mostrado.

## Límites

- La pantalla necesita servirse por HTTP (`npm run dev` o GitHub Pages): abrir `dist/index.html` con doble clic no funciona.
- Con más de 48 periodos, cada pieza de la lámina junta varios cupones; la tabla los muestra uno por uno. Los pagos muy pequeños se dibujan agrandados para poder tocarlos, y la lámina lo avisa.
- La pantalla usa la tolerancia automática de `comprobar` y no permite cambiarla.
- No calcula impuestos, inflación, tasa flotante, redención anticipada ni periodos irregulares. No trae datos de mercado ni da consejo de inversión.
- TCEA y TREA están definidas en el [Reglamento de Gestión de Conducta de Mercado (Res. SBS 3274-2017)](https://www.bn.com.pe/transparenciabn/transparencia-financiera/Res-SBS-3274-2017-Reglamento-Gestion-Conducta-Mercado.pdf) para préstamos y depósitos. Aplicarlas a un bono es una analogía de clase.
- `comprobar` solo reconoce una lista cerrada de errores, de uno en uno: tasa efectiva dividida entre los pagos por año, nominal tratada como efectiva, capitalización equivocada, gracia total sin capitalizar, amortizar sobre el nominal y descontar un periodo corrido. Dos errores a la vez, o cualquier otro, se informan como desvío sin causa.
- Sin `tolerancia`, `comprobar` acepta por celda lo mayor entre el nominal × 0.00001 (0.01 para un nominal de 1,000) y una unidad del último decimal que escribiste. Si todo entra ahí pero un error típico reproduce mejor tus valores, lo avisa sin darlo por seguro. Si el redondeo de tus decimales ya explica la diferencia, no avisa: con pocos decimales, un error chico puede pasar sin que lo note. Si redondeaste a céntimos en cada paso, en plazos largos la diferencia acumulada puede pasar la tolerancia.
- La columna pegada usa punto decimal y empieza en el periodo 1. La coma se lee como separador de miles: `24,695` es 24,695 y no 24.695.
- Las tasas van de 0 a 1,000 %: no se admiten negativas. El plazo llega a 100 años.
- Los números son de coma flotante, pensados para estudiar, no para liquidar operaciones.

## Licencia

[MIT](LICENSE). Las letras [Fraunces](public/licencias/Fraunces-OFL.txt) e [Instrument Sans](public/licencias/InstrumentSans-OFL.txt) van dentro del proyecto con licencia SIL OFL 1.1.
