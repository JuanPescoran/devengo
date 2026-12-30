const NOMBRES: Record<string, string> = {
  nominal: 'el valor nominal',
  baseDias: 'la base de días',
  'plazo.pagosPorAnio': 'los pagos por año',
  'plazo.anios': 'el plazo en años',
  'plazo.emision': 'la fecha de emisión',
  'plazo.vencimiento': 'la fecha de vencimiento',
  fechaValuacion: 'la fecha de valuación',
  'gracia.periodos': 'los periodos de gracia',
  'gracia.tipo': 'el tipo de gracia',
  metodo: 'el método',
  colocacionPct: 'la colocación',
  primaPct: 'la prima',
  costos: 'los costos',
  cupon: 'la tasa cupón',
  'cupon.tipo': 'el tipo de la tasa cupón',
  'cupon.pct': 'la tasa cupón',
  'cupon.capitalizacion': 'la capitalización del cupón',
  mercado: 'la tasa de mercado',
  'mercado.tipo': 'el tipo de la tasa de mercado',
  'mercado.pct': 'la tasa de mercado',
  'mercado.capitalizacion': 'la capitalización del mercado',
};

export function nombreDe(campo: string): string {
  const costo = /^costos\[(\d+)\]\.(pct|paga)$/.exec(campo);
  if (costo) return costo[2] === 'pct' ? `el costo ${Number(costo[1]) + 1}` : `quién paga el costo ${Number(costo[1]) + 1}`;
  return NOMBRES[campo] ?? 'este dato';
}

/** Pone coma de miles a la parte entera de un número ya escrito con punto decimal. */
export function conMiles(numero: string): string {
  return numero.replace(/^([-−]?)(\d+)/, (_, signo: string, entero: string) => signo + entero.replace(/\B(?=(\d{3})+$)/g, ','));
}
