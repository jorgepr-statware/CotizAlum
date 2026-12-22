/**
 * Fórmulas de despiece reutilizables. Cada serie llama estas funciones con
 * SUS perfiles, descuentos y herrajes, así una serie nueva solo es configuración.
 *
 * Todas las medidas están en cm.
 */
import type { Desglose, PiezaPerfil, TipoCorte } from './breakdown';
import type { DescuentosBatiente, DescuentosCorrediza, DescuentosFijo } from './descuentos';
import type { PerfilRef } from './prices';
import type { DatosProducto } from './types';

const num = (v: unknown, def = 0) => {
  const n = typeof v === 'number' ? v : parseFloat(String(v ?? ''));
  return Number.isFinite(n) ? n : def;
};
const pieza = (uso: string, largo: number, cantidad: number, corte: TipoCorte): PiezaPerfil => ({ uso, largo, cantidad, corte });
/** Marco de 4 lados a inglete: 2 horizontales + 2 verticales por cada `n`. */
const cuadro = (uso: string, ancho: number, alto: number, n = 1) => [
  pieza(`${uso} horizontal`, ancho, 2 * n, '45'),
  pieza(`${uso} vertical`, alto, 2 * n, '45'),
];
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
    marco: PerfilRef;
    hoja: PerfilRef;
    traslape: PerfilRef;
    adaptadorOxxo: PerfilRef;
    adaptadorRiel: PerfilRef;
    mosquitero: PerfilRef;
  };
  descuentos: DescuentosCorrediza;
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
  const cortaAncho = anchoHoja - D.hojaHorizontal;
  const cortaAlto = A - D.hojaVertical;
  const perimetroHoja = 2 * (cortaAncho + cortaAlto);
  const perimetroHojas = perimetroHoja * n;

  // Perfiles
  out.perfil(P.marco, cuadro('Marco', W, A), 'Perímetro del marco');
  out.perfil(P.hoja, cuadro('Hoja', cortaAncho, cortaAlto, n), `${n} hojas`);
  const alturasTraslape = oxxo ? 2 * (n - 2) : 2 * (n - 1);
  out.perfil(P.traslape, [pieza('Traslape', A - D.traslape, alturasTraslape, '90')], `${alturasTraslape} alturas`);
  if (oxxo) out.perfil(P.adaptadorOxxo, [pieza('Adaptador OXXO', A - D.traslape, 1, '90')], 'Cruce central');

  const rielesExtra = oxxo ? 0 : Math.max(0, n - cfg.rielesBase);
  if (rielesExtra > 0) out.perfil(P.adaptadorRiel, [pieza('Riel extra', W, 2 * rielesExtra, '90')], `${rielesExtra} riel(es) extra`);

  // Vidrio (por hoja)
  const areaVidrio = Math.max(0, anchoHoja - D.vidrio) * Math.max(0, A - D.vidrio) * n;
  out.vidrio(String(d.vidrio), String(d.grosor), areaVidrio);

  // Mosquitero: corrediza 1, OXXO 2 (uno por cada móvil central)
  if (bool(d.mosquitero)) {
    const mosquiteros = oxxo ? 2 : 1;
    out.perfil(P.mosquitero, cuadro('Mosquitero', cortaAncho, cortaAlto, mosquiteros), `${mosquiteros} mosquitero(s)`);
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
  perfiles: { marco: PerfilRef; junquillo: PerfilRef };
  descuentos: DescuentosFijo;
  pijas: number;
}

export const fijo = (cfg: ConfigFijo) => (d: DatosProducto, out: Desglose) => {
  validarMedidas(d, out);
  validarVidrio(d, out);
  if (out.errores.length) return;
  const W = d.width;
  const A = d.height;
  const perimetro = 2 * (W + A);
  out.perfil(cfg.perfiles.marco, cuadro('Marco', W, A), 'Perímetro');
  const J = cfg.descuentos.junquillo;
  out.perfil(cfg.perfiles.junquillo, cuadro('Junquillo', W - J, A - J), 'Perímetro');
  out.vidrio(String(d.vidrio), String(d.grosor), Math.max(0, W - cfg.descuentos.vidrio) * Math.max(0, A - cfg.descuentos.vidrio));
  out.metros('Vinil', perimetro);
  out.pieza('Pija', cfg.pijas);
  out.pieza('Taquete', cfg.pijas);
  out.pieza('Escuadra Universal', 8, 'Marco');
};

// ───────────────────── BATIENTE (abatible, proyección, puerta) ─────────────────────

export interface ConfigBatiente {
  perfiles: {
    marco: PerfilRef;
    /** Perfil de hoja. Si es función, se elige según los datos (ej. apertura interior/exterior). */
    hoja: PerfilRef | ((d: DatosProducto) => PerfilRef);
    junquillo: PerfilRef;
    /** Travesaño inferior de la hoja (puertas). */
    zoclo?: PerfilRef;
  };
  descuentos: DescuentosBatiente;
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

  if (cfg.marcoTresLados) {
    out.perfil(P.marco, [pieza('Marco superior', W, 1, '45'), pieza('Marco vertical', A, 2, '45-90')], '3 lados');
  } else {
    out.perfil(P.marco, cuadro('Marco', W, A), 'Perímetro');
  }
  const nombreHoja = typeof P.hoja === 'function' ? P.hoja(d) : P.hoja;
  if (P.zoclo) {
    // Puerta: zoclo abajo, perfil de hoja en los otros 3 lados
    out.perfil(
      nombreHoja,
      [pieza('Hoja superior', anchoHoja, hojas, '45'), pieza('Hoja vertical', altoHoja, 2 * hojas, '45-90')],
      `${hojas} hoja(s)`,
    );
    out.perfil(P.zoclo, [pieza('Zoclo', anchoHoja, hojas, '90')]);
  } else {
    out.perfil(nombreHoja, cuadro('Hoja', anchoHoja, altoHoja, hojas), `${hojas} hoja(s)`);
  }
  out.perfil(P.junquillo, cuadro('Junquillo', anchoVidrio, altoVidrio, hojas));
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
