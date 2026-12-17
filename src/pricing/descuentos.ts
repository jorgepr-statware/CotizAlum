/**
 * DESCUENTOS DE CORTE (cm). Único lugar para ajustarlos.
 * De aquí salen tanto el precio como las medidas del plan de cortes.
 *
 * Los comentarios "Indalum" son los valores del catálogo Euroalum, como referencia:
 * https://indalum.com.mx/descargas/Indalum-Catalogo-Linea-Euroalum.pdf
 */

export interface DescuentosCorrediza {
  /** Se resta al ancho de cada hoja (ancho ÷ n.º de hojas). Negativo = se suma. */
  hojaHorizontal: number;
  /** Se resta al alto de cada hoja. */
  hojaVertical: number;
  /** Se resta a cada altura de traslape / adaptador OXXO. */
  traslape: number;
  /** Se resta al ancho y alto de cada hoja para obtener el vidrio. */
  vidrio: number;
}

export interface DescuentosFijo {
  /** Se resta al ancho y al alto para obtener cada junquillo. */
  junquillo: number;
  /** Se resta al ancho y al alto para obtener el vidrio. */
  vidrio: number;
}

export interface DescuentosBatiente {
  /** Se resta al ancho (por hoja) y al alto para obtener la hoja. */
  hoja: number;
  /** Se resta al ancho (por hoja) y al alto para junquillo y vidrio. */
  vidrio: number;
}

// Indalum 4000 (2 hojas): ancho hoja (H+0.2)/2, alto hoja −6.2, traslape −6.5
export const CORREDIZA_4000: DescuentosCorrediza = { hojaHorizontal: 0, hojaVertical: 6.2, traslape: 6.5, vidrio: 5 };

// Indalum no publica tabla de cortes para el fijo
export const FIJO_4000: DescuentosFijo = { junquillo: 0, vidrio: 5 };

// Indalum 2500 (2 hojas): ancho hoja (H−0.4)/2, alto hoja −6.3, traslape −6.5
export const CORREDIZA_2500: DescuentosCorrediza = { hojaHorizontal: 0, hojaVertical: 5, traslape: 5, vidrio: 5 };
export const PUERTA_CORREDIZA_2500: DescuentosCorrediza = { hojaHorizontal: 0, hojaVertical: 5, traslape: 5, vidrio: 12 };
export const FIJO_2500: DescuentosFijo = { junquillo: 0, vidrio: 5 };

// Indalum 2500: hoja −4.2, junquillo −11.4.  Indalum 4000: hoja −6.6, junquillo −15.6
export const ABATIBLE_2500: DescuentosBatiente = { hoja: 6.2, vidrio: 15 };
export const PROYECCION_2500: DescuentosBatiente = { hoja: 6.2, vidrio: 15 };

// Indalum 2500 (apertura interior): hoja −7.5 de ancho y −4.7 de alto, zoclo −18.9
export const PUERTA_ABATIBLE_2500: DescuentosBatiente = { hoja: 6, vidrio: 18 };
