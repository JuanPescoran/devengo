# <img src="public/favicon.svg" width="28" alt=""> Dominó

[![CI](https://github.com/JuanPescoran/domino/actions/workflows/ci.yml/badge.svg)](https://github.com/JuanPescoran/domino/actions/workflows/ci.yml)

Adelantaste plata a tu préstamo. Dominó te dice si el banco la aplicó bien, cuánto pagarías de más si no, y qué escribir en tu reclamo. Todo se calcula en tu equipo.

![Las fichas de un préstamo: diez cayeron con un pago anticipado](docs/captura.png)

[Demo](https://juanpescoran.github.io/domino/) · **In English:** checks whether a Peruvian bank applied a loan prepayment correctly. Paste the old and new payment schedules; it works out the rate, finds what went wrong (unapplied payment, missing principal, a rate increase, days charged twice…) and drafts the claim. No column mapping needed: it recognises them by arithmetic. TypeScript core, React, three.js; nothing leaves the browser.

## Dos repositorios

| Repositorio | Qué tiene |
|---|---|
| **domino**, este | La pantalla: fichas, formulario y resultado |
| [domino-calculo](https://github.com/JuanPescoran/domino-calculo) | El cálculo: leer la tabla, hallar la tasa, comparar y redactar |

No hay servidor: por eso nada sale de tu equipo.

## Qué problema resuelve

En el Perú puedes adelantar parte de tu préstamo sin penalidad. Si pagas más de dos cuotas, ese dinero baja tu deuda y eliges si reduces el número de cuotas o su monto. El problema es comprobarlo: el banco te da otra tabla de números y nadie te dice si está bien.

Ha pasado. En 2023, una clienta de Tacna pagó S/ 35,383.59 para bajar su deuda y S/ 18,801.20 se fueron a intereses, seguros y portes; [Indecopi le dio la razón](https://img.lpderecho.pe/wp-content/uploads/2026/01/Resolucion-3129-2025-SPC-Indecopi-LPDerecho.pdf).

## Cómo probarlo

Necesitas Node 22.12 o superior.

```
npm ci
npm run dev
```

En la portada, empuja una ficha. Más abajo, «Llenar con un ejemplo» trae dos cronogramas y un pago mal aplicado.

```
npm run pruebas
npm run compilar
python pruebas/recorrido.py
```

## Cómo sabe que está mal

1. **Lee la tabla sin pedirte nada.** Capital y saldo forman una cadena: lo que baja uno es el otro. El interés es la columna que da una tasa constante.
2. **Halla la tasa.** Con los cronogramas que publican Ripley, BBVA y Caja Paita sale la misma TEA que dicen ellos, con dos decimales.
3. **Rehace la cuenta.** Primero el interés de los días que pasaron; lo demás baja la deuda.
4. **Compara.** Si una cifra no suma, avisa que quizá la copiaste mal antes de culpar al banco.

## Qué tan bien funciona

[La medición](https://github.com/JuanPescoran/domino-calculo/blob/main/docs/medicion.md) la escribe una prueba del cálculo: 200 préstamos bien aplicados y 1,400 con un error sembrado. No acusó a ninguno de los buenos y encontró la causa en todos los malos. El banco de esa prueba es inventado: **falta probarlo con cronogramas de personas**.

## Límites

- Solo soles, un pago anticipado a la vez y un préstamo al día.
- Se pega texto. Todavía no lee PDF ni fotos.
- Con dos o tres cuotas por pagar y otro orden de columnas, puede no reconocer la tabla. Lo dice.
- Es una ayuda para reclamar, no asesoría legal.

[Por qué está hecho así](docs/decisiones.md) · Licencia MIT. Las letras tienen [su propia licencia](public/licencias).
