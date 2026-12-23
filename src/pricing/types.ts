import type { Desglose } from './breakdown';

export type Categoria = 'ventana' | 'puerta';

export type InputFieldType = 'select' | 'stepper' | 'toggle';

export interface InputField {
  id: string;
  label: string;
  type: InputFieldType;
  /** Para select. Si es función se calcula con los valores actuales (ej. grosores según el vidrio). */
  options?: { label: string; value: string }[] | ((values: Record<string, unknown>) => { label: string; value: string }[]);
  defaultValue?: string | number | boolean;
  min?: number;
  max?: number;
  /** Si es true, el último valor elegido se reutiliza al agregar el siguiente producto (color, vidrio...). */
  recordar?: boolean;
  ayuda?: string;
  /** Select: sin valor elegido se muestra la primera opción (y el cálculo usa esa). */
  primeraPorDefecto?: boolean;
}

/** Datos que recibe el cálculo: medidas en cm + valores de los inputs. */
export interface DatosProducto {
  width: number;
  height: number;
  [key: string]: unknown;
}

export interface TipoProducto {
  /** id único global, ej. "4000-corrediza". */
  id: string;
  serieId: string;
  categoria: Categoria;
  nombre: string;
  descripcion: string;
  icono: IconoProducto;
  inputs: InputField[];
  calcular: (d: DatosProducto, out: Desglose) => void;
  /** Texto corto que describe la configuración elegida (ej. "XO", "OXXO"). */
  describir?: (d: DatosProducto) => string;
  /** Advertencia visible al elegir este tipo (ej. perfiles por confirmar). */
  aviso?: string;
}

export type IconoProducto =
  | 'corrediza'
  | 'oxxo'
  | 'fijo'
  | 'abatible'
  | 'proyeccion'
  | 'puerta-abatible'
  | 'puerta-corrediza';

export interface Serie {
  /** Número grande de la tarjeta; si falta, se toman los dígitos del nombre. */
  numero?: string;
  id: string;
  nombre: string;
  descripcion: string;
  tipos: TipoProducto[];
}
