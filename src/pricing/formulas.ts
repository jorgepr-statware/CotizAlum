/**
 * Fórmulas de despiece reutilizables. Cada serie llama estas funciones con
 * SUS perfiles, descuentos y herrajes, así una serie nueva solo es configuración.
 *
 * Todas las medidas están en cm.
 */
import type { Desglose, PiezaPerfil, TipoCorte } from './breakdown';
import type { DescuentosBatiente, DescuentosCorrediza, DescuentosFijo, DescuentosPuertaBatiente } from './descuentos';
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
    /** Riel doble: sin mosquitero. */
    marco: PerfilRef;
    /** Riel triple: con mosquitero (el tercer carril es del mosquitero). */
    marcoMosquitero: PerfilRef;
    hoja: PerfilRef;
    traslape: PerfilRef;
    /** Solo si la serie tiene OXXO. */
    adaptadorOxxo?: PerfilRef;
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
}

/** Orden de hojas por defecto (X = móvil, O = fija): XO, XOX, OXO, XX… */
export const secuenciaHojas = (fijas: number, moviles: number, oxxo: boolean): string => {
  if (oxxo) {
    const izq = Math.ceil(fijas / 2);
    return 'O'.repeat(izq) + 'X'.repeat(moviles) + 'O'.repeat(fijas - izq);
  }
  if (fijas === 0) return 'X'.repeat(moviles);
  if (fijas === 1) return 'X'.repeat(Math.ceil(moviles / 2)) + 'O' + 'X'.repeat(Math.floor(moviles / 2));
  if (fijas === 2 && moviles >= 1) return 'O' + 'X'.repeat(moviles) + 'O';
  // Más fijas: se alternan empezando por una fija
  let f = fijas;
  let m = moviles;
  let s = '';
  for (let turnoFija = true; f + m > 0; turnoFija = !turnoFija) {
    if ((turnoFija && f > 0) || m === 0) {
      s += 'O';
      f--;
    } else {
      s += 'X';
      m--;
    }
  }
  return s;
};

/** Todos los órdenes posibles con esas hojas; el de por defecto va primero. */
export const ordenesPosibles = (fijas: number, moviles: number): string[] => {
  const salida = new Set<string>([secuenciaHojas(fijas, moviles, false)]);
  const armar = (s: string, f: number, m: number) => {
    if (f === 0 && m === 0) return void salida.add(s);
    if (f > 0) armar(s + 'O', f - 1, m);
    if (m > 0) armar(s + 'X', f, m - 1);
  };
  if (fijas + moviles <= 8) armar('', fijas, moviles);
  return [...salida];
};

/** Orden elegido por el usuario si corresponde a las hojas actuales; si no, el de por defecto. */
export const ordenHojas = (d: DatosProducto, oxxo: boolean): string => {
  const f = num(d.hojasFijas);
  const m = num(d.hojasMoviles);
  const o = String(d.orden ?? '');
  const valido = !oxxo && o.length === f + m && [...o].filter((c) => c === 'O').length === f && /^[OX]+$/.test(o);
  return valido ? o : secuenciaHojas(f, m, oxxo);
};

/** Hojas móviles que caben en el riel sin adaptador. Con más, cada móvil extra lleva un adaptador riel (arriba y abajo). */
const MOVILES_SIN_ADAPTADOR = 2;

/** Mosquiteros pedidos. Las cotizaciones viejas guardaban solo `mosquitero: true` (= 1). */
export const numMosquiteros = (d: DatosProducto) => (d.mosquiteros !== undefined ? num(d.mosquiteros) : bool(d.mosquitero) ? 1 : 0);

/**
 * Corrediza con N hojas fijas y M móviles.
 * - Corrediza normal: cada cruce entre hojas lleva 2 traslapes, salvo entre dos fijas juntas (OO), que no lleva.
 *   El orden de las hojas (XXO, OOX…) se elige en el formulario.
 * - OXXO: el cruce central (móvil-móvil) lleva ADAPTADOR OXXO en lugar de traslapes,
 *   los demás cruces llevan traslape -> 2·(n−2) alturas + 1 altura de adaptador OXXO.
 *   OXXO corre en 2 rieles, por eso no lleva adaptador riel.
 * - El marco es riel doble; con mosquitero, riel triple.
 * - Adaptador riel solo con 3 o más hojas móviles (no OXXO): XOX y OXO caben en 2 carriles.
 * - Mosquiteros: los que se pidan (normalmente 1), hasta uno por hoja móvil.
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
  const mosquiteros = numMosquiteros(d);
  if (mosquiteros > moviles) out.error('No puede haber más mosquiteros que hojas móviles.');
  if (oxxo && !cfg.perfiles.adaptadorOxxo) out.error('Esta serie no tiene OXXO.');
  if (out.errores.length) return;

  const { perfiles: P, descuentos: D, herrajes: H } = cfg;
  const W = d.width;
  const A = d.height;
  const perimetroMarco = 2 * (W + A);
  const cortaAncho = (W + D.hojaAncho) / n;
  const cortaAlto = A - D.hojaAlto;
  const perimetroHoja = 2 * (cortaAncho + cortaAlto);
  const perimetroHojas = perimetroHoja * n;

  // Perfiles
  if (mosquiteros > 0) out.perfil(P.marcoMosquitero, cuadro('Marco', W, A), 'Riel triple (con mosquitero)');
  else out.perfil(P.marco, cuadro('Marco', W, A), 'Riel doble');
  out.perfil(P.hoja, cuadro('Hoja', cortaAncho, cortaAlto, n), `${n} hojas`);
  const orden = ordenHojas(d, oxxo);
  const cruces = [...orden].slice(1).filter((c, i) => !(c === 'O' && orden[i] === 'O')).length;
  const alturasTraslape = oxxo ? 2 * (n - 2) : 2 * cruces;
  out.perfil(P.traslape, [pieza('Traslape', A - D.traslape, alturasTraslape, '90')], `${alturasTraslape} alturas`);
  if (oxxo && P.adaptadorOxxo) out.perfil(P.adaptadorOxxo, [pieza('Adaptador OXXO', A - D.traslape, 1, '90')], 'Cruce central');

  const rielesExtra = oxxo ? 0 : Math.max(0, moviles - MOVILES_SIN_ADAPTADOR);
  if (rielesExtra > 0) out.perfil(P.adaptadorRiel, [pieza('Riel extra', W, 2 * rielesExtra, '90')], `${rielesExtra} riel(es) extra`);

  // Vidrio (por hoja)
  const areaVidrio = Math.max(0, (W - D.vidrioAncho) / n) * Math.max(0, A - D.vidrioAlto) * n;
  out.vidrio(String(d.vidrio), String(d.grosor), areaVidrio);

  // Mosquitero: mismo tamaño que la hoja (Indalum 2199 y 1612)
  if (mosquiteros > 0) {
    out.perfil(P.mosquitero, cuadro('Mosquitero', cortaAncho, cortaAlto, mosquiteros), `${mosquiteros} mosquitero(s)`);
    out.area('Tela Mosquitera', cortaAncho * cortaAlto * mosquiteros);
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
  return ordenHojas(d, false);
};

// ───────────────────────────────── FIJO ─────────────────────────────────

export interface ConfigFijo {
  perfiles: { marco: PerfilRef; junquillo: PerfilRef } | ((d: DatosProducto) => { marco: PerfilRef; junquillo: PerfilRef });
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
  const P = typeof cfg.perfiles === 'function' ? cfg.perfiles(d) : cfg.perfiles;
  out.perfil(P.marco, cuadro('Marco', W, A), 'Perímetro');
  const J = cfg.descuentos.junquillo;
  out.perfil(P.junquillo, cuadro('Junquillo', W - J, A - J), 'Perímetro');
  out.vidrio(String(d.vidrio), String(d.grosor), Math.max(0, W - cfg.descuentos.vidrio) * Math.max(0, A - cfg.descuentos.vidrio));
  out.metros('Vinil', perimetro);
  out.pieza('Pija', cfg.pijas);
  out.pieza('Taquete', cfg.pijas);
  out.pieza('Escuadra Universal', 8, 'Marco');
};

// ──────────────────────── BATIENTE (abatible y proyección) ────────────────────────

/** Ventana de una sola hoja: marco, hoja y junquillo en cuadro a 45°, un vidrio. */
export interface ConfigBatiente {
  perfiles: {
    marco: PerfilRef;
    /** Perfil de hoja. Si es función, se elige según los datos (ej. apertura interior/exterior). */
    hoja: PerfilRef | ((d: DatosProducto) => PerfilRef);
    junquillo: PerfilRef;
  };
  descuentos: DescuentosBatiente;
  /** Herrajes: [nombre aditamento, cantidad | función, nota]. */
  herrajes: [string, number | ((d: DatosProducto) => number), string?][];
  pijas: number;
}

const ponerHerrajes = (d: DatosProducto, out: Desglose, herrajes: ConfigBatiente['herrajes']) => {
  for (const [nombre, cant, nota] of herrajes) out.pieza(nombre, typeof cant === 'function' ? cant(d) : cant, nota);
};

export const batiente = (cfg: ConfigBatiente) => (d: DatosProducto, out: Desglose) => {
  validarMedidas(d, out);
  validarVidrio(d, out);
  if (out.errores.length) return;

  const { perfiles: P, descuentos: D } = cfg;
  const W = d.width;
  const A = d.height;
  const anchoVidrio = Math.max(0, W - D.vidrio);
  const altoVidrio = Math.max(0, A - D.vidrio);

  out.perfil(P.marco, cuadro('Marco', W, A), 'Perímetro');
  out.perfil(typeof P.hoja === 'function' ? P.hoja(d) : P.hoja, cuadro('Hoja', W - D.hoja, A - D.hoja));
  out.perfil(P.junquillo, cuadro('Junquillo', W - D.junquillo, A - D.junquillo));
  out.vidrio(String(d.vidrio), String(d.grosor), anchoVidrio * altoVidrio);
  ponerHerrajes(d, out, cfg.herrajes);

  out.metros('Vinil', 2 * (anchoVidrio + altoVidrio));
  out.pieza('Pija', cfg.pijas);
  out.pieza('Taquete', cfg.pijas);
  out.pieza('Escuadra Universal', 12, '4 hoja + 8 marco');
};

// ─────────────────────────────── PUERTA BATIENTE ───────────────────────────────

/**
 * Puerta de una hoja con travesaño a media altura y 2 vidrios (tabla Indalum 2500, apertura interior):
 * marco en 3 lados, hoja en 3 lados (cabezal a 45°, verticales 45°/90°), travesaño y zoclo a 90°
 * entre los verticales, y junquillo recto a 90° alrededor de cada vidrio.
 */
export interface ConfigPuertaBatiente {
  perfiles: { marco: PerfilRef; hoja: PerfilRef; travesano: PerfilRef; zoclo: PerfilRef; junquillo: PerfilRef };
  descuentos: DescuentosPuertaBatiente;
  herrajes: ConfigBatiente['herrajes'];
  pijas: number;
}

export const puertaBatiente = (cfg: ConfigPuertaBatiente) => (d: DatosProducto, out: Desglose) => {
  validarMedidas(d, out);
  validarVidrio(d, out);
  if (out.errores.length) return;

  const { perfiles: P, descuentos: D } = cfg;
  const W = d.width;
  const A = d.height;
  const anchoVidrio = Math.max(0, W - D.vidrioAncho);
  const altoVidrio = Math.max(0, (A - D.vidrioAlto) / 2);

  out.perfil(P.marco, [pieza('Marco superior', W, 1, '45'), pieza('Marco vertical', A, 2, '45-90')], '3 lados');
  out.perfil(P.hoja, [pieza('Hoja superior', W - D.hojaAncho, 1, '45'), pieza('Hoja vertical', A - D.hojaAlto, 2, '45-90')], '3 lados');
  out.perfil(P.travesano, [pieza('Travesaño', W - D.travesano, 1, '90')], 'A media hoja');
  out.perfil(P.zoclo, [pieza('Zoclo', W - D.travesano, 1, '90')]);
  out.perfil(
    P.junquillo,
    [pieza('Junquillo horizontal', W - D.junquilloAncho, 4, '90'), pieza('Junquillo vertical', (A - D.junquilloAlto) / 2, 4, '90')],
    '2 vidrios',
  );
  out.vidrio(String(d.vidrio), String(d.grosor), anchoVidrio * altoVidrio * 2);
  ponerHerrajes(d, out, cfg.herrajes);

  out.metros('Vinil', 2 * (anchoVidrio + altoVidrio) * 2);
  out.pieza('Pija', cfg.pijas);
  out.pieza('Taquete', cfg.pijas);
  out.pieza('Escuadra Universal', 12, '4 hoja + 8 marco');
};
