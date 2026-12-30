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

// ─────────────────────────── LÍNEA DE 3" (TRADICIONAL) ───────────────────────────
// POR CONFIRMAR. Tomados de fragmentos del catálogo Perfiletto "Línea de 3"" (mismas claves que la lista):
// la tabla completa no se pudo leer y los fragmentos no coinciden del todo. Ajústalos con tu tabla de taller.
// La tabla es de 2 hojas (ancho/2); con más hojas se usa ancho ÷ hojas. Todo se corta a 90°.

/**
 * Corredizas de 3" (del taller, 30 dic 2026). Ventana y puerta usan los mismos perfiles (de puerta).
 * Marco: jamba c/mosq arriba y riel s/mosq abajo sin descuento; jambas s/mosq a los lados: alto − jambaLateral.
 * Hoja: cabezal y zoclo ancho ÷ hojas − horizontal; cerco y traslape alto − verticalFija / verticalMovil.
 * Mosquitero: horizontal ancho ÷ hojas + mosquiteroHorizontalMas; vertical alto − mosquiteroVertical.
 */
export interface DescuentosTradicional {
  jambaLateral: number;
  horizontal: number;
  verticalFija: number;
  verticalMovil: number;
  mosquiteroHorizontalMas: number;
  mosquiteroVertical: number;
  /** Vidrio aproximado (por confirmar): ancho ÷ hojas − esto, alto − esto. */
  vidrioAncho: number;
  vidrioAlto: number;
}
const CORREDIZA_3_TALLER = { jambaLateral: 2.6, horizontal: 9.2, verticalFija: 3, verticalMovil: 4, mosquiteroHorizontalMas: 1, mosquiteroVertical: 1.8 };
export const CORREDIZA_3: DescuentosTradicional = { ...CORREDIZA_3_TALLER, vidrioAncho: 7, vidrioAlto: 11 };
export const PUERTA_CORREDIZA_3: DescuentosTradicional = { ...CORREDIZA_3_TALLER, vidrioAncho: 15, vidrioAlto: 20 };

/** Fijo de 3": escalonado en los 4 lados a la medida completa, junquillo y vidrio. */
export interface DescuentosFijoTradicional {
  /** Junquillos horizontales: ancho − esto. */
  junquilloHorizontal: number;
  /** Junquillos verticales: alto − esto. */
  junquilloVertical: number;
  /** Vidrio: ancho y alto − esto. (Aproximado, por confirmar.) */
  vidrio: number;
}
// Del taller: escalonado 9136 sin descuento; junquillo 9112 horizontales − 5.8 y verticales − 9.0
export const FIJO_3: DescuentosFijoTradicional = { junquilloHorizontal: 5.8, junquilloVertical: 9.0, vidrio: 8.0 };

// ─────────────────────── PUERTAS BATIENTES TRADICIONALES Y PROYECCIÓN S-35 ───────────────────────
// Del taller (30 dic 2026): todo a 90° en las puertas, 45° en la S-35. DESCUENTOS PENDIENTES: todos en 0 por ahora.

/** Puerta batiente tradicional (1750 y abatible de 3"), de una hoja. */
export interface DescuentosPuertaTradicional {
  /** Marco a los lados: alto − esto (el de arriba va al ancho completo). */
  marcoLateral: number;
  /** Cercos de la hoja: alto − esto. */
  cerco: number;
  /** Cabezal y zoclo: ancho − esto. */
  horizontal: number;
  /** Intermedio horizontal: ancho − esto. */
  intermedioHorizontal: number;
  /** Intermedio vertical: alto − esto. */
  intermedioVertical: number;
  /** Junquillos (si lleva): horizontales ancho del vidrio − esto, verticales alto del vidrio − esto. */
  junquilloHorizontal: number;
  junquilloVertical: number;
  /** Vidrio: ancho − esto, alto − esto (total de la hoja, antes de partirlo por el intermedio). */
  vidrioAncho: number;
  vidrioAlto: number;
  /** Altura del intermedio horizontal desde el piso (cm). */
  alturaIntermedio: number;
}
const PUERTA_PENDIENTE: DescuentosPuertaTradicional = {
  marcoLateral: 0,
  cerco: 0,
  horizontal: 0,
  intermedioHorizontal: 0,
  intermedioVertical: 0,
  junquilloHorizontal: 0,
  junquilloVertical: 0,
  vidrioAncho: 0,
  vidrioAlto: 0,
  alturaIntermedio: 100,
};
export const PUERTA_1750: DescuentosPuertaTradicional = { ...PUERTA_PENDIENTE };
export const PUERTA_ABATIBLE_3: DescuentosPuertaTradicional = { ...PUERTA_PENDIENTE };

/** Proyección S-35: contramarco y marco colonial en los 4 lados, a 45°. */
export interface DescuentosProyeccionS35 {
  /** Contramarco: ancho y alto − esto. */
  contramarco: number;
  /** Marco colonial (la hoja): ancho y alto − esto. */
  marco: number;
  vidrioAncho: number;
  vidrioAlto: number;
  /** Mosquitero: solera 5173 y tela, ancho y alto − esto. */
  mosquitero: number;
}
export const PROYECCION_S35: DescuentosProyeccionS35 = { contramarco: 0, marco: 5, vidrioAncho: 4.5, vidrioAlto: 4.5, mosquitero: 4 };

// ─────────────────────────────── SERIE 3800 (Euroalum) ───────────────────────────────
// Indalum, Línea Euroalum, Serie 3800 (págs. 35-38), en cm. H = ancho, V = alto. Todo a 90°, salvo mosquitero.
//   Ventana doble: riel H−2.5 (2), jamba V (2), zoclo y cabezal (H−10.2)/2 (4), cerco V−6.8, traslape V−6.8,
//   vidrio (H−19.8)/2 × V−19.1. Puerta doble: zoclo y cabezal (H−9.3)/2, cerco y traslape V−6.8, vidrio (H−25.4)/2 × V−22.8.
//   Puerta triple: riel triple H−2.5, jamba triple V, vidrio (H−31.6)/3 × V−22.8.
//   Mosquitero (ventana doble): cabezal mosquitero H, guía H (45°) y V−5.5 (45°-90°), hoja mosquitero (H+3.5)/2 y V−5.2 (45°).
// Con otras cantidades de hojas se extrapola: el vidrio pierde 6.2 cm más por cada hoja (25.4 → 31.6 de 2 a 3 hojas)
// y la hoja guarda con el vidrio la misma diferencia que en la de 2 hojas.
export interface DescuentosCorrediza3800 {
  /** Rieles de arriba y abajo: ancho − esto. */
  riel: number;
  /** Zoclo y cabezal con 2 hojas: (ancho − esto) / 2. */
  horizontal2: number;
  /** Cercos, traslapes y adaptador OXXO: alto − esto. */
  vertical: number;
  /** Vidrio con 2 hojas: (ancho − esto) / 2. */
  vidrioAncho2: number;
  /** Lo que el vidrio pierde de más por cada hoja después de 2. */
  vidrioPorHoja: number;
  vidrioAlto: number;
  /** Guía de mosquitero (verticales): alto − esto. */
  guiaMosquitero: number;
  /** Hoja mosquitero: ancho ÷ hojas + esto; alto − mosquiteroAlto. */
  mosquiteroAnchoMas: number;
  mosquiteroAlto: number;
}
export const CORREDIZA_3800: DescuentosCorrediza3800 = {
  riel: 2.5,
  horizontal2: 10.2,
  vertical: 6.8,
  vidrioAncho2: 19.8,
  vidrioPorHoja: 6.2,
  vidrioAlto: 19.1,
  guiaMosquitero: 5.5,
  mosquiteroAnchoMas: 1.75,
  mosquiteroAlto: 5.2,
};
export const PUERTA_CORREDIZA_3800: DescuentosCorrediza3800 = { ...CORREDIZA_3800, horizontal2: 9.3, vidrioAncho2: 25.4, vidrioAlto: 22.8 };
