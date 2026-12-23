/**
 * DESCUENTOS DE CORTE (cm). Único lugar para ajustarlos.
 * De aquí salen tanto el precio como las medidas del plan de cortes.
 *
 * Valores del catálogo Indalum Euroalum (sus tablas están en mm; aquí en cm):
 * https://indalum.com.mx/descargas/Indalum-Catalogo-Linea-Euroalum.pdf
 * Las tablas de corrediza son de 2 hojas. Con más hojas se reparte igual entre todas (extrapolado).
 */

/**
 * Lo que se pierde en la punta de la tira (cm). Un riel de corrediza más ancho que
 * (largo de la tira − esto) se parte en tramos iguales que se unen a 90°.
 */
export const MARGEN_TIRA = 1;

export interface DescuentosCorrediza {
  /** Se suma al ancho total antes de dividirlo entre las hojas: ancho de hoja = (ancho + esto) ÷ hojas. Negativo = se resta. */
  hojaAncho: number;
  /** Se resta al alto para obtener el alto de cada hoja (y del mosquitero). */
  hojaAlto: number;
  /** Se resta al alto para obtener cada traslape / adaptador OXXO. */
  traslape: number;
  /** Ancho de cada vidrio = (ancho − esto) ÷ hojas. */
  vidrioAncho: number;
  /** Alto de cada vidrio = alto − esto. */
  vidrioAlto: number;
}

export interface DescuentosFijo {
  /** Se resta al ancho y al alto para obtener cada junquillo. */
  junquillo: number;
  /** Se resta al ancho y al alto para obtener el vidrio. */
  vidrio: number;
}

export interface DescuentosBatiente {
  /** Se resta al ancho y al alto para obtener la hoja. */
  hoja: number;
  /** Se resta al ancho y al alto para obtener el junquillo. */
  junquillo: number;
  /** Se resta al ancho y al alto para obtener el vidrio. */
  vidrio: number;
}

/** Puerta batiente con travesaño a media altura y 2 vidrios (Indalum 2500, apertura interior). */
export interface DescuentosPuertaBatiente {
  /** Cabezal de la hoja: ancho − esto. */
  hojaAncho: number;
  /** Verticales de la hoja: alto − esto. */
  hojaAlto: number;
  /** Travesaño y zoclo, entre los verticales: ancho − esto. */
  travesano: number;
  /** Junquillos horizontales: ancho − esto (4 piezas). */
  junquilloAncho: number;
  /** Junquillos verticales: (alto − esto) ÷ 2 (4 piezas). */
  junquilloAlto: number;
  /** Vidrio: ancho − esto. */
  vidrioAncho: number;
  /** Cada vidrio: (alto − esto) ÷ 2. */
  vidrioAlto: number;
}

// Indalum 4000 ventana doble corrediza: hoja (H+2)/2 y V−62, traslape V−65, vidrio (H−206)/2 × V−166
export const CORREDIZA_4000: DescuentosCorrediza = { hojaAncho: 0.2, hojaAlto: 6.2, traslape: 6.5, vidrioAncho: 20.6, vidrioAlto: 16.6 };

// Indalum 4000 puerta doble corrediza (tabla de la hoja 2319): hoja (H+22)/2 y V−62, traslape 2344 V−65,
// vidrio (H−266)/2 × V−205. Se usa igual para la hoja 2316, que no tiene tabla propia.
export const PUERTA_CORREDIZA_4000: DescuentosCorrediza = { hojaAncho: 2.2, hojaAlto: 6.2, traslape: 6.5, vidrioAncho: 26.6, vidrioAlto: 20.5 };

// Indalum no publica tabla de cortes para el fijo: valores aproximados, por confirmar
export const FIJO_4000: DescuentosFijo = { junquillo: 0, vidrio: 5 };
export const FIJO_2500: DescuentosFijo = { junquillo: 0, vidrio: 5 };

// Indalum 2500 ventana y puerta doble corrediza: hoja (H−4)/2 y V−63, traslape V−65, vidrio (H−215)/2 × V−170
export const CORREDIZA_2500: DescuentosCorrediza = { hojaAncho: -0.4, hojaAlto: 6.3, traslape: 6.5, vidrioAncho: 21.5, vidrioAlto: 17 };
export const PUERTA_CORREDIZA_2500: DescuentosCorrediza = CORREDIZA_2500;

// Indalum 2500 ventana batiente: hoja H−42 y V−42, junquillo 1668 H−114 y V−114, vidrio H−127 × V−127
export const ABATIBLE_2500: DescuentosBatiente = { hoja: 4.2, junquillo: 11.4, vidrio: 12.7 };
export const PROYECCION_2500: DescuentosBatiente = ABATIBLE_2500;

// Indalum 2500 puerta batiente apertura interior: hoja 1683 H−75 y V−47, 1682 y zoclo H−189,
// junquillo 1684 H−218 y (V−262)/2, 2 vidrios (H−194) × (V−272)/2
export const PUERTA_ABATIBLE_2500: DescuentosPuertaBatiente = {
  hojaAncho: 7.5,
  hojaAlto: 4.7,
  travesano: 18.9,
  junquilloAncho: 21.8,
  junquilloAlto: 26.2,
  vidrioAncho: 19.4,
  vidrioAlto: 27.2,
};
