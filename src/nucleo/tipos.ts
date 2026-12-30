export const CAPITALIZACIONES = {
  anual: 1,
  semestral: 2,
  cuatrimestral: 3,
  trimestral: 4,
  bimestral: 6,
  mensual: 12,
  quincenal: 24,
  diaria: 'base',
} as const;

export const PAGOS_POR_ANIO = [1, 2, 3, 4, 6, 12] as const;

export type Capitalizacion = keyof typeof CAPITALIZACIONES;

export type Tasa =
  | { tipo: 'efectiva'; pct: number }
  | { tipo: 'nominal'; pct: number; capitalizacion: Capitalizacion };

export type Plazo =
  | { anios: number; pagosPorAnio: number }
  | { emision: string; vencimiento: string; pagosPorAnio: number };

export type Metodo = 'bullet' | 'frances' | 'aleman';

export interface Costo {
  nombre: string;
  pct: number;
  paga: 'emisor' | 'bonista';
}

export interface Caso {
  nominal: number;
  plazo: Plazo;
  cupon: Tasa;
  mercado: Tasa;
  metodo: Metodo;
  gracia?: { periodos: number; tipo: 'total' | 'parcial' };
  colocacionPct?: number;
  primaPct?: number;
  costos?: Costo[];
  baseDias?: 360 | 365;
  fechaValuacion?: string;
}

export const COLUMNAS = [
  'saldoInicial',
  'interes',
  'amortizacion',
  'cuota',
  'prima',
  'saldoFinal',
  'flujo',
  'valorPresente',
] as const;

export type Columna = (typeof COLUMNAS)[number];

export type Fila = Record<Columna, number> & { periodo: number; fecha?: string };

export interface Rendimiento {
  pct: number;
  tasaPeriodoPct: number;
  residuo: number;
}

export interface Valuacion {
  fecha: string;
  periodo: number;
  diasTranscurridos: number;
  diasPeriodo: number;
  fraccion: number;
  precioSucio: number;
  interesCorrido: number;
  precioLimpio: number;
}

export interface Resultado {
  caso: Caso;
  periodos: number;
  pagosPorAnio: number;
  teaCuponPct: number;
  teaMercadoPct: number;
  tasaCuponPeriodoPct: number;
  tasaMercadoPeriodoPct: number;
  flujo: Fila[];
  precio: number;
  precioPct: number;
  dmac: number;
  dmod: number;
  convexidad: number;
  colocacionPct: number;
  pagaBonista: number;
  recibeEmisor: number;
  trea: Rendimiento;
  tcea: Rendimiento;
  valuacion?: Valuacion;
}
