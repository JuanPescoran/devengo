import { describe, expect, it } from 'vitest';
import { DEL_BANCO, deMuestra, malAplicado, N, planear } from '../../src/pantalla/ejemplo';
import { comprobarPago, leerCronograma } from '../../src/prestamo';

describe('el ejemplo de la portada', () => {
  it('cada ficha que se empuja deja justo las cuotas que quedan de pie', () => {
    for (let quedan = 1; quedan < N; quedan++) expect(planear(quedan).quedan).toBe(quedan);
  });

  it('tumbar más cuesta más y ahorra más, sin pasar de lo que cobra el banco', () => {
    const planes = Array.from({ length: N }, (_, quedan) => planear(quedan));
    for (let k = 1; k < planes.length; k++) {
      expect(planes[k - 1]!.monto).toBeGreaterThan(planes[k]!.monto);
      expect(planes[k - 1]!.ahorro).toBeGreaterThan(planes[k]!.ahorro);
    }
    expect(planes[0]!.ahorro).toBeLessThan(DEL_BANCO);
  });

  it('avisa cuando el pago es tan chico que el banco puede tomarlo como adelanto', () => {
    expect(planear(N - 1).esAdelanto).toBe(true);
    expect(planear(20).esAdelanto).toBe(false);
  });

  it('un pago mal aplicado siempre deja fichas en pie y cuesta más', () => {
    for (const quedan of [null, 1, 10, 25]) {
      const { plan, cuotas, deMas } = malAplicado(quedan);
      expect(cuotas.length).toBeGreaterThan(plan.quedan);
      expect(deMas).toBeGreaterThan(0);
    }
  });

  it('los datos de muestra se pueden pegar y encuentran la falla', () => {
    const { antes, nuevo, fecha, monto } = deMuestra();
    const viejo = leerCronograma(antes);
    const v = comprobarPago(viejo, { fecha, monto: Number(monto.replace(/,/g, '')), eleccion: 'plazo' }, leerCronograma(nuevo, viejo));
    expect(v.hallazgos.map((h) => h.que)).toEqual(['capital']);
    expect(v.dudas).toEqual([]);
  });
});
