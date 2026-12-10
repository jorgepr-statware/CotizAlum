/**
 * Fórmulas de despiece reutilizables. Cada serie llama estas funciones con
 * SUS perfiles, descuentos y herrajes, así una serie nueva solo es configuración.
 *
 * Todas las medidas están en cm.
 */
import type { Desglose } from './breakdown';
import type { DatosProducto } from './types';

const num = (v: unknown, def = 0) => {
  const n = typeof v === 'number' ? v : parseFloat(String(v ?? ''));
  return Number.isFinite(n) ? n : def;
};
const bool = (v: unknown) => v === true || v === 'true';

/** Valida medidas comunes. Devuelve false si hay errores. */
const validarMedidas = (d: DatosProducto, out: Desglose) => {
  if (!(d.width > 0)) out.error('El ancho debe ser mayor a 0.');
  if (!(d.height > 0)) out.error('El alto debe ser mayor a 0.');
  if (!d.color) out.error('Selecciona el color del aluminio.');
  return out.errores.length === 0;
};

const validarVidrio = (d: DatosProducto, out: Desglose) => {
  if (!d.vidrio) out.error('Selecciona el tipo de vidrio.');
  if (!d.grosor) out.error('Selecciona el grosor del vidrio.');
};

// ───────────────────────────── CORREDIZA / OXXO ─────────────────────────────

export interface ConfigCorrediza {
  perfiles: {
    marco: string;
    hoja: string;
    traslape: string;
    adaptadorOxxo: string;
    adaptadorRiel: string;
    mosquitero: string;
  };
  descuentos: {
    /** Se resta a la altura de cada hoja. */
    hojaVertical: number;
    /** Se resta a cada altura de traslape / adaptador OXXO. */
    traslape: number;
    /** Se resta al ancho y alto de cada hoja para obtener el vidrio. */
    vidrio: number;
  };
  herrajes: {
    carretilla: string;
    /** Jaladera / cierre: 1 por hoja móvil. */
    cierre: string;
    pijas: number;
  };
  /** Rieles que trae el marco sin adaptador. Hojas por encima de esto requieren ADAPTADOR RIEL. */
  rielesBase: number;
}

/**
 * Corrediza con N hojas fijas y M móviles.
 * - Corrediza normal: entre cada par de hojas hay un cruce con 2 traslapes -> 2·(n−1) alturas.
 * - OXXO: el cruce central (móvil-móvil) lleva ADAPTADOR OXXO en lugar de traslapes,
 *   los demás cruces llevan traslape -> 2·(n−2) alturas + 1 altura de adaptador OXXO.
 *   OXXO corre en 2 rieles, por eso no lleva adaptador riel.
 */
export const corrediza = (cfg: ConfigCorrediza, oxxo: boolean) => (d: DatosProducto, out: Desglose) => {
  validarMedidas(d, out);
  validarVidrio(d, out);
  const fijas = num(d.hojasFijas);
  const moviles = num(d.hojasMoviles);
  const n = fijas + moviles;
  if (moviles < 1) out.error('Debe haber al menos 1 hoja móvil.');
  if (n < 2) out.error('Una corrediza necesita al menos 2 hojas.');
  if (oxxo && moviles < 2) out.error('Una OXXO necesita 2 hojas móviles al centro.');
  if (out.errores.length) return;

  const { perfiles: P, descuentos: D, herrajes: H } = cfg;
  const W = d.width;
  const A = d.height;
  const anchoHoja = W / n;
  const perimetroMarco = 2 * (W + A);
  const perimetroHoja = 2 * (anchoHoja + A - D.hojaVertical);
  const perimetroHojas = perimetroHoja * n;

  // Perfiles
  out.perfil(P.marco, perimetroMarco, 'Perímetro del marco');
  out.perfil(P.hoja, perimetroHojas, `${n} hojas`);
  const alturasTraslape = oxxo ? 2 * (n - 2) : 2 * (n - 1);
  out.perfil(P.traslape, (A - D.traslape) * alturasTraslape, `${alturasTraslape} alturas`);
  if (oxxo) out.perfil(P.adaptadorOxxo, A - D.traslape, 'Cruce central');

  const rielesExtra = oxxo ? 0 : Math.max(0, n - cfg.rielesBase);
  if (rielesExtra > 0) out.perfil(P.adaptadorRiel, 2 * W * rielesExtra, `${rielesExtra} riel(es) extra`);

  // Vidrio (por hoja)
  const areaVidrio = Math.max(0, anchoHoja - D.vidrio) * Math.max(0, A - D.vidrio) * n;
  out.vidrio(String(d.vidrio), String(d.grosor), areaVidrio);

  // Mosquitero: corrediza 1, OXXO 2 (uno por cada móvil central)
  if (bool(d.mosquitero)) {
    const mosquiteros = oxxo ? 2 : 1;
    out.perfil(P.mosquitero, perimetroHoja * mosquiteros, `${mosquiteros} mosquitero(s)`);
    out.area('Tela Mosquitera', anchoHoja * A * mosquiteros);
    out.pieza('Unero', mosquiteros);
  }

  // Aditamentos
  out.pieza(H.carretilla, moviles * 2, '2 por hoja móvil');
  out.metros('Vinil', perimetroHojas);
  out.metros('Felpa', perimetroHojas * 2 + perimetroMarco);
  out.pieza('Pija', H.pijas);
  out.pieza('Taquete', H.pijas);
  out.pieza('Escuadra de Alineacion', n * 8, '8 por hoja');
  out.pieza('Escuadra Universal', n * 4 + 8 + rielesExtra * 4, '4 por hoja + 8 marco + 4 por riel extra');
  out.pieza('Kit de Topes', Math.ceil(n / 2));
  out.pieza(H.cierre, moviles, '1 por hoja móvil');
};

export const describirCorrediza = (oxxo: boolean) => (d: DatosProducto) => {
  const f = num(d.hojasFijas);
  const m = num(d.hojasMoviles);
  if (oxxo) return f === 2 && m === 2 ? 'OXXO' : `OXXO ${f} fijas + ${m} móviles`;
  if (f === 1 && m === 1) return 'XO';
  if (f === 0) return 'X'.repeat(m);
  if (f === 1 && m === 2) return 'XOX';
  if (f === 2 && m === 1) return 'OXO';
  return `${f} fijas + ${m} móviles`;
};

// ───────────────────────────────── FIJO ─────────────────────────────────

export interface ConfigFijo {
  perfiles: { marco: string; junquillo: string };
  descuentos: { vidrio: number };
  pijas: number;
}

export const fijo = (cfg: ConfigFijo) => (d: DatosProducto, out: Desglose) => {
  validarMedidas(d, out);
  validarVidrio(d, out);
  if (out.errores.length) return;
  const W = d.width;
  const A = d.height;
  const perimetro = 2 * (W + A);
  out.perfil(cfg.perfiles.marco, perimetro, 'Perímetro');
  out.perfil(cfg.perfiles.junquillo, perimetro, 'Perímetro');
  out.vidrio(String(d.vidrio), String(d.grosor), Math.max(0, W - cfg.descuentos.vidrio) * Math.max(0, A - cfg.descuentos.vidrio));
  out.metros('Vinil', perimetro);
  out.pieza('Pija', cfg.pijas);
  out.pieza('Taquete', cfg.pijas);
  out.pieza('Escuadra Universal', 8, 'Marco');
};

// ───────────────────── BATIENTE (abatible, proyección, puerta) ─────────────────────

export interface ConfigBatiente {
  perfiles: {
    marco: string;
    /** Perfil de hoja. Si es función, se elige según los datos (ej. apertura interior/exterior). */
    hoja: string | ((d: DatosProducto) => string);
    junquillo: string;
    /** Travesaño inferior de la hoja (puertas). */
    zoclo?: string;
  };
  descuentos: {
    /** Se resta al ancho (por hoja) y al alto para obtener la hoja. */
    hoja: number;
    /** Se resta al ancho (por hoja) y al alto para junquillo y vidrio. */
    vidrio: number;
  };
  /** Puertas: el marco va en 3 lados (sin umbral). */
  marcoTresLados?: boolean;
  /** Herrajes por hoja: [nombre aditamento, cantidad por hoja | función]. */
  herrajesPorHoja: [string, number | ((d: DatosProducto) => number), string?][];
  /** Herrajes por producto. */
  herrajesPorProducto?: [string, number, string?][];
  pijas: number;
}

export const batiente = (cfg: ConfigBatiente) => (d: DatosProducto, out: Desglose) => {
  validarMedidas(d, out);
  validarVidrio(d, out);
  const hojas = num(d.hojas, 1);
  if (hojas < 1) out.error('Debe haber al menos 1 hoja.');
  if (out.errores.length) return;

  const { perfiles: P, descuentos: D } = cfg;
  const W = d.width;
  const A = d.height;
  const anchoHoja = W / hojas - D.hoja;
  const altoHoja = A - D.hoja;
  const anchoVidrio = Math.max(0, W / hojas - D.vidrio);
  const altoVidrio = Math.max(0, A - D.vidrio);

  out.perfil(P.marco, cfg.marcoTresLados ? W + 2 * A : 2 * (W + A), cfg.marcoTresLados ? '3 lados' : 'Perímetro');
  const nombreHoja = typeof P.hoja === 'function' ? P.hoja(d) : P.hoja;
  if (P.zoclo) {
    // Puerta: zoclo abajo, perfil de hoja en los otros 3 lados
    out.perfil(nombreHoja, (anchoHoja + 2 * altoHoja) * hojas, `${hojas} hoja(s)`);
    out.perfil(P.zoclo, anchoHoja * hojas);
  } else {
    out.perfil(nombreHoja, 2 * (anchoHoja + altoHoja) * hojas, `${hojas} hoja(s)`);
  }
  out.perfil(P.junquillo, 2 * (anchoVidrio + altoVidrio) * hojas);
  out.vidrio(String(d.vidrio), String(d.grosor), anchoVidrio * altoVidrio * hojas);

  for (const [nombre, cant, nota] of cfg.herrajesPorHoja) {
    const c = typeof cant === 'function' ? cant(d) : cant;
    out.pieza(nombre, c * hojas, nota);
  }
  for (const [nombre, cant, nota] of cfg.herrajesPorProducto ?? []) out.pieza(nombre, cant, nota);

  out.metros('Vinil', 2 * (anchoVidrio + altoVidrio) * hojas);
  out.pieza('Pija', cfg.pijas);
  out.pieza('Taquete', cfg.pijas);
  out.pieza('Escuadra Universal', hojas * 4 + 8, '4 por hoja + 8 marco');
};
