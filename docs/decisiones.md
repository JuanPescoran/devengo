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
| La coma con tres cifras detrás se lee como miles (`1,000` es mil) | Es el formato de Excel en Perú y no se puede distinguir de una coma decimal | Rechazar toda coma sin punto, (lo propuso la revisión): también rechazaría `1,000` |
| El divisor de la fracción son los días 30E/360 del periodo, aunque no sean 360 / f | La revisión señaló que la víspera de un pago el 31 ya da fracción 1. Es propio de 30E/360; dividir entre 180 puede dar fracciones mayores que 1 | Divisor fijo 360 / f |
| `comprobar` avisa del error típico que calza mejor aun dentro de la tolerancia, sin darlo por seguro | Con nominales chicos o pocos decimales el error cabe en el redondeo | Callar, o marcarlo como desvío |
