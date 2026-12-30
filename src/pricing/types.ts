import type { Desglose } from './breakdown';

export type Categoria = 'ventana' | 'puerta';

export type InputFieldType = 'select' | 'stepper' | 'toggle' | 'modulos' | 'tableros' | 'lateral';

/** Módulo de una ventana compuesta (de abajo hacia arriba). */
export interface Modulo {
  tipoId: string;
  /** Alto en cm. Se ignora si `restante`. */
  alto: number;
  /** Toma el alto que sobra del total. Solo uno. */
  restante?: boolean;
  /** Valores de los inputs del tipo del módulo (sin color: es el de la ventana). */
  datos: Record<string, unknown>;
}

/** Ventana o fijo al lado de una puerta bandera. */
export interface Lateral {
  tipoId: string;
  /** Ancho en cm (la puerta toma el resto). */
  ancho: number;
  datos: Record<string, unknown>;
}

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
  /** Tipo 'modulos': tipos que se pueden encimar. */
  tiposModulo?: () => TipoProducto[];
  /** Tipo 'modulos': módulos con los que empieza una ventana nueva. */
  modulosIniciales?: (recordados: Record<string, unknown>) => Modulo[];
  /** Tipo 'lateral': ventana o fijo con el que empieza una puerta bandera. */
  lateralInicial?: (recordados: Record<string, unknown>) => Lateral;
  /** Si es false con los valores actuales, el campo no se muestra (ej. vidrio en una puerta toda de duela). */
  visible?: (values: Record<string, unknown>) => boolean;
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
  /** Si la categoría depende de las opciones (ventana compuesta con un módulo de puerta). */
  categoriaDe?: (d: DatosProducto) => Categoria;
  /** Partes del nombre que cambian según las opciones (título, cristal, mosquitero, duo). */
  resumen?: (d: DatosProducto) => Partial<{ titulo: string; cristal: string; mosquiteros: number; duo: boolean }>;
}

export type IconoProducto =
  | 'corrediza'
  | 'oxxo'
  | 'fijo'
  | 'abatible'
  | 'proyeccion'
  | 'puerta-abatible'
  | 'puerta-corrediza'
  | 'compuesta'
  | 'bandera';

export interface Serie {
  /** Número grande de la tarjeta; si falta, se toman los dígitos del nombre. */
  numero?: string;
  id: string;
  nombre: string;
  descripcion: string;
  tipos: TipoProducto[];
}
