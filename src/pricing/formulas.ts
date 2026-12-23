/**
 * Fórmulas de despiece reutilizables. Cada serie llama estas funciones con
 * SUS perfiles, descuentos y herrajes, así una serie nueva solo es configuración.
 *
 * Todas las medidas están en cm.
 */
import type { Desglose, PiezaPerfil, TipoCorte } from './breakdown';
import type { DescuentosBatiente, DescuentosCorrediza, DescuentosFijo, DescuentosPuertaBatiente } from './descuentos';
import { MARGEN_TIRA } from './descuentos';
import { findPerfil, type PerfilRef } from './prices';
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
    /** Riel doble: hasta 2 carriles. */
    marco: PerfilRef;
    /** Riel triple: 3 carriles o más (con adaptador riel desde el 4º). */
    marcoTriple: PerfilRef;
    hoja: PerfilRef;
    /** Hoja duo (doble vidrio). Si existe, el formulario deja elegirla. */
    hojaDuo?: PerfilRef;
    traslape: PerfilRef;
    /** Solo si la serie tiene OXXO. */
    adaptadorOxxo?: PerfilRef;
    adaptadorRiel: PerfilRef;
    mosquitero: PerfilRef;
  };
  /** Partir rieles y adaptador riel en tramos si no caben en la tira (default: sí). */
  partirRiel?: boolean;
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

/** En cuántos tramos iguales hay que partir una pieza de largo `largo` para que quepa en la tira del perfil. */
export const tramosPara = (ref: PerfilRef, largo: number) => {
  const util = (findPerfil(ref)?.medida ?? 610) - MARGEN_TIRA;
  return util > 0 ? Math.max(1, Math.ceil(largo / util)) : 1;
};

/** Cuadro (arriba, abajo y lados) con los horizontales partidos: esquinas a 45° y uniones a 90°. `n` cuadros. */
const marcoPartido = (uso: string, ancho: number, alto: number, tramos: number, n = 1): PiezaPerfil[] => {
  if (tramos <= 1) return cuadro(uso, ancho, alto, n);
  const largo = ancho / tramos;
  return [
    pieza(`${uso} horizontal (tramo de esquina)`, largo, 4 * n, '45-90'),
    pieza(`${uso} horizontal (tramo central)`, largo, 2 * (tramos - 2) * n, '90'),
    pieza(`${uso} vertical`, alto, 2 * n, '45'),
  ];
};

/**
 * Carriles que necesita una corrediza:
 * - Las móviles juntas (XX) van cada una en su carril; las fijas ocupan uno más.
 *   XO, XOX, OXO, XX → 2 · OXX, XXO, XXX → 3 · OXXX → 4.
 * - En OXXO las móviles del centro se unen con el adaptador OXXO, así que cuenta cada lado:
 *   OXXO → 2 · OXXXXO → 3 · OXXXXXXO → 4.
 * - El mosquitero ocupa un carril más.
 */
export const carrilesCorrediza = (orden: string, oxxo: boolean, mosquiteros: number) => {
  const fijas = orden.includes('O') ? 1 : 0;
  const moviles = [...orden].filter((c) => c === 'X').length;
  const corrida = oxxo ? Math.ceil(moviles / 2) : Math.max(0, ...(orden.match(/X+/g) ?? []).map((r) => r.length));
  return Math.max(2, corrida + fijas) + (mosquiteros > 0 ? 1 : 0);
};

/** Mosquiteros pedidos. Las cotizaciones viejas guardaban solo `mosquitero: true` (= 1). */
export const numMosquiteros = (d: DatosProducto) => (d.mosquiteros !== undefined ? num(d.mosquiteros) : bool(d.mosquitero) ? 1 : 0);

/**
 * Corrediza con N hojas fijas y M móviles.
 * - Corrediza normal: cada cruce entre hojas lleva 2 traslapes, salvo entre dos fijas juntas (OO), que no lleva.
 *   El orden de las hojas (XXO, OOX…) se elige en el formulario.
 * - OXXO: el cruce central (móvil-móvil) lleva ADAPTADOR OXXO en lugar de traslapes,
 *   los demás cruces llevan traslape -> 2·(n−2) alturas + 1 altura de adaptador OXXO.
 *   OXXO corre en 2 rieles, por eso no lleva adaptador riel.
 * - Carriles (carrilesCorrediza): 2 → riel doble; 3 → riel triple; cada carril de más → un adaptador riel
 *   completo (arriba, abajo y lados), ensamblado al riel triple.
 * - Mosquiteros: los que se pidan (normalmente 1), hasta uno por hoja móvil.
 * - Si el ancho no cabe en la tira del riel (ej. 7.00 m con tira de 6.10), el riel de arriba y el de abajo
 *   y el adaptador riel se parten en tramos iguales (2 de 3.50) que se unen a 90° al centro.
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
  if (oxxo && moviles % 2 !== 0) out.error('Una OXXO lleva el mismo número de hojas móviles de cada lado (2, 4 o 6).');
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
  const orden = ordenHojas(d, oxxo);
  const carriles = carrilesCorrediza(orden, oxxo, mosquiteros);
  const riel = carriles <= 2 ? P.marco : P.marcoTriple;
  const tramos = cfg.partirRiel === false ? 1 : tramosPara(riel, W);
  const nota = `${carriles <= 2 ? 'Riel doble' : 'Riel triple'} (${carriles} carriles)`;
  out.perfil(riel, marcoPartido('Marco', W, A, tramos), tramos > 1 ? `${nota}, partido en ${tramos} tramos` : nota);
  const duo = bool(d.duo) && P.hojaDuo !== undefined;
  out.perfil(duo && P.hojaDuo !== undefined ? P.hojaDuo : P.hoja, cuadro('Hoja', cortaAncho, cortaAlto, n), duo ? `${n} hojas duo` : `${n} hojas`);
  const cruces = [...orden].slice(1).filter((c, i) => !(c === 'O' && orden[i] === 'O')).length;
  const alturasTraslape = oxxo ? 2 * (n - 2) : 2 * cruces;
  out.perfil(P.traslape, [pieza('Traslape', A - D.traslape, alturasTraslape, '90')], `${alturasTraslape} alturas`);
  if (oxxo && P.adaptadorOxxo) out.perfil(P.adaptadorOxxo, [pieza('Adaptador OXXO', A - D.traslape, 1, '90')], 'Cruce central');

  const rielesExtra = Math.max(0, carriles - 3);
  if (rielesExtra > 0) {
    const t = cfg.partirRiel === false ? 1 : tramosPara(P.adaptadorRiel, W);
    out.perfil(P.adaptadorRiel, marcoPartido('Adaptador riel', W, A, t, rielesExtra), `${rielesExtra} carril(es) extra`);
  }

  // Vidrio (por hoja); la hoja duo lleva doble vidrio
  const areaVidrio = Math.max(0, (W - D.vidrioAncho) / n) * Math.max(0, A - D.vidrioAlto) * n * (duo ? 2 : 1);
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
  if (oxxo) return secuenciaHojas(f, m, true);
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

// ─────────────────────────── CORREDIZA TRADICIONAL (línea de 3") ───────────────────────────

/**
 * Corrediza de línea tradicional, armada con pija y todo cortado a 90°:
 * - Marco: jamba arriba (ancho), riel abajo (ancho) y jambas a los lados (alto). Con mosquitero: jamba y riel con mosquitero.
 * - Cada hoja: cabezal y zoclo (ancho ÷ hojas − descuento de fija o de móvil) y dos verticales (alto − descuento):
 *   traslape donde se cruza con otra hoja, cerco del lado de la jamba (cerco fijo en las fijas,
 *   cerco de ventana o de puerta en las móviles). Entre dos fijas juntas no hay traslape.
 * - OXXO: las dos móviles del centro llevan cerco y un adaptador OXXO entre ellas.
 * - El riel tiene 2 carriles (+1 para el mosquitero): no admite móviles juntas que necesiten un 3º (OXX, XXX).
 */
export interface ConfigTradicional {
  perfiles: {
    jamba: PerfilRef;
    jambaMosquitero: PerfilRef;
    riel: PerfilRef;
    rielMosquitero: PerfilRef;
    cabezal: PerfilRef;
    zoclo: PerfilRef;
    cercoFijo: PerfilRef;
    cerco: PerfilRef;
    traslape: PerfilRef;
    adaptadorOxxo: PerfilRef;
    mosquiteroHorizontal: PerfilRef;
    mosquiteroVertical: PerfilRef;
  };
  descuentos: import('./descuentos').DescuentosTradicional;
  herrajes: ConfigCorrediza['herrajes'];
  partirRiel?: boolean;
}

export const corredizaTradicional = (cfg: ConfigTradicional, oxxo: boolean) => (d: DatosProducto, out: Desglose) => {
  validarMedidas(d, out);
  validarVidrio(d, out);
  const fijas = num(d.hojasFijas);
  const moviles = num(d.hojasMoviles);
  const n = fijas + moviles;
  if (moviles < 1) out.error('Debe haber al menos 1 hoja móvil.');
  if (n < 2) out.error('Una corrediza necesita al menos 2 hojas.');
  if (oxxo && moviles !== 2) out.error('La OXXO de 3" lleva 2 hojas móviles al centro.');
  const mosquiteros = numMosquiteros(d);
  if (mosquiteros > moviles) out.error('No puede haber más mosquiteros que hojas móviles.');
  const orden = ordenHojas(d, oxxo);
  if (!out.errores.length && carrilesCorrediza(orden, oxxo, 0) > 2)
    out.error(`El riel de 3" tiene 2 carriles: ${orden} necesita ${carrilesCorrediza(orden, oxxo, 0)}. Separa las móviles con una fija (ej. XOX).`);
  if (out.errores.length) return;

  const { perfiles: P, descuentos: D, herrajes: H } = cfg;
  const W = d.width;
  const A = d.height;
  const conMosq = mosquiteros > 0;

  // Marco
  const jamba = conMosq ? P.jambaMosquitero : P.jamba;
  const riel = conMosq ? P.rielMosquitero : P.riel;
  const tramos = (ref: PerfilRef) => (cfg.partirRiel === false ? 1 : tramosPara(ref, W));
  const horizontal = (uso: string, ref: PerfilRef) => {
    const t = tramos(ref);
    return pieza(t > 1 ? `${uso} (tramo)` : uso, W / t, t, '90');
  };
  out.perfil(jamba, [horizontal('Jamba superior', jamba), pieza('Jamba lateral', A, 2, '90')], conMosq ? 'Jamba con mosquitero' : 'Marco');
  out.perfil(riel, [horizontal('Riel', riel)], conMosq ? 'Riel con mosquitero' : undefined);

  // Hojas
  const base = W / n;
  const anchoFija = base - D.horizontalFija;
  const anchoMovil = base - D.horizontalMovil;
  const alto = A - D.vertical;
  const nf = [...orden].filter((c) => c === 'O').length;
  const nm = n - nf;
  const horizontales: PiezaPerfil[] = [];
  if (nf) horizontales.push(pieza('Hoja fija', anchoFija, nf, '90'));
  if (nm) horizontales.push(pieza('Hoja móvil', anchoMovil, nm, '90'));
  const cabezales = horizontales.map((p) => ({ ...p, uso: `Cabezal ${p.uso.toLowerCase()}` }));
  const zoclos = horizontales.map((p) => ({ ...p, uso: `Zoclo ${p.uso.toLowerCase()}` }));
  // En la puerta el mismo perfil va arriba y abajo: un solo renglón
  if (P.cabezal === P.zoclo) out.perfil(P.zoclo, [...cabezales, ...zoclos], 'Cabezal y zoclo');
  else {
    out.perfil(P.cabezal, cabezales);
    out.perfil(P.zoclo, zoclos);
  }

  // Verticales de cada hoja: lado izquierdo y derecho
  let cercosFijos = 0;
  let cercos = 0;
  let traslapes = 0;
  const centro = oxxo ? orden.indexOf('XX') : -1;
  for (let i = 0; i < n; i++) {
    for (const lado of [-1, 1]) {
      const j = i + lado;
      const esFija = orden[i] === 'O';
      if (j < 0 || j >= n) {
        if (esFija) cercosFijos++;
        else cercos++;
      } else if (oxxo && Math.min(i, j) === centro) {
        cercos++; // cruce central de la OXXO
      } else if (esFija && orden[j] === 'O') {
        cercosFijos++;
      } else {
        traslapes++;
      }
    }
  }
  if (cercosFijos) out.perfil(P.cercoFijo, [pieza('Cerco fijo', alto, cercosFijos, '90')]);
  if (cercos) out.perfil(P.cerco, [pieza('Cerco', alto, cercos, '90')]);
  if (traslapes) out.perfil(P.traslape, [pieza('Traslape', alto, traslapes, '90')]);
  if (oxxo) out.perfil(P.adaptadorOxxo, [pieza('Adaptador OXXO', alto, 1, '90')], 'Cruce central');

  // Vidrio
  const vAncho = Math.max(0, base - D.vidrioAncho);
  const vAlto = Math.max(0, A - D.vidrioAlto);
  out.vidrio(String(d.vidrio), String(d.grosor), vAncho * vAlto * n);

  // Mosquitero: del tamaño de la hoja móvil
  if (conMosq) {
    out.perfil(P.mosquiteroHorizontal, [pieza('Mosquitero horizontal', anchoMovil, 2 * mosquiteros, '90')], `${mosquiteros} mosquitero(s)`);
    out.perfil(P.mosquiteroVertical, [pieza('Mosquitero vertical', alto, 2 * mosquiteros, '90')]);
    out.area('Tela Mosquitera', anchoMovil * alto * mosquiteros);
    out.pieza('Unero', mosquiteros);
  }

  // Aditamentos
  out.pieza(H.carretilla, moviles * 2, '2 por hoja móvil');
  out.metros('Vinil', 2 * (vAncho + vAlto) * n);
  out.metros('Felpa', 2 * ((nf * anchoFija + nm * anchoMovil) + 2 * n * alto) + 2 * (W + A));
  out.pieza('Pija', H.pijas);
  out.pieza('Taquete', H.pijas);
  out.pieza(H.cierre, moviles, '1 por hoja móvil');
};

/** Fijo de línea tradicional: bolsas a los lados, escalonado abajo y canal arriba; junquillo alrededor del vidrio. Todo a 90°. */
export interface ConfigFijoTradicional {
  perfiles: { bolsa: PerfilRef; escalonado: PerfilRef; canal: PerfilRef; junquillo: PerfilRef };
  descuentos: import('./descuentos').DescuentosFijoTradicional;
  pijas: number;
}

export const fijoTradicional = (cfg: ConfigFijoTradicional) => (d: DatosProducto, out: Desglose) => {
  validarMedidas(d, out);
  validarVidrio(d, out);
  if (out.errores.length) return;
  const { perfiles: P, descuentos: D } = cfg;
  const W = d.width;
  const A = d.height;
  out.perfil(P.bolsa, [pieza('Bolsa lateral', A, 2, '90')]);
  out.perfil(P.escalonado, [pieza('Escalonado inferior', W - D.horizontal, 1, '90')]);
  out.perfil(P.canal, [pieza('Canal superior', W - D.horizontal, 1, '90')]);
  out.perfil(P.junquillo, [pieza('Junquillo horizontal', W - D.junquillo, 2, '90'), pieza('Junquillo vertical', A - D.junquillo, 2, '90')]);
  const vA = Math.max(0, W - D.vidrio);
  const vH = Math.max(0, A - D.vidrio);
  out.vidrio(String(d.vidrio), String(d.grosor), vA * vH);
  out.metros('Vinil', 2 * (vA + vH));
  out.pieza('Pija', cfg.pijas);
  out.pieza('Taquete', cfg.pijas);
};
