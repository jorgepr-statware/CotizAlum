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
 * - El riel tiene 2 carriles: lleva 1 fija y 1 móvil. Las demás fijas van al piso, armadas como fijo de 3".
 *   (OXO, OOX, OXOX → 1 o 2 fijas al piso.)
 * - Con más de 1 móvil (XOX, XX, XXX, OXXO…) se calcula igual que hasta ahora, con aviso de fórmula pendiente.
 * - Los descuentos del fijo de piso están pendientes: por ahora usa los del fijo de 3" al tamaño de su hoja.
 */
export interface ConfigTradicional {
  perfiles: {
    /** Lados del marco. */
    jamba: PerfilRef;
    /** Arriba del marco (siempre la de mosquitero). */
    jambaMosquitero: PerfilRef;
    /** Abajo del marco (siempre el riel sin mosquitero). */
    riel: PerfilRef;
    /** Solo cuando lleva mosquitero, 1 pieza al ancho. */
    adaptadorMosquitero: PerfilRef;
    cabezal: PerfilRef;
    zoclo: PerfilRef;
    cerco: PerfilRef;
    traslape: PerfilRef;
    adaptadorOxxo: PerfilRef;
    mosquiteroHorizontal: PerfilRef;
    mosquiteroVertical: PerfilRef;
  };
  descuentos: import('./descuentos').DescuentosTradicional;
  herrajes: ConfigCorrediza['herrajes'];
  partirRiel?: boolean;
  /** Cómo se arma la fija que no cabe en el riel y va al piso. */
  fijoPiso: ConfigFijoTradicional;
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
  if (out.errores.length) return;
  const ordenTotal = ordenHojas(d, oxxo);
  if (moviles > 1) out.aviso(`Fórmula pendiente: el riel de 3" lleva 1 fija y 1 móvil; ${ordenTotal} se calcula provisionalmente con todas las hojas en el riel.`);
  // Con 1 móvil, el riel lleva la móvil y una fija junto a ella; las demás fijas van al piso
  const alPiso = new Set<number>();
  if (moviles === 1 && fijas > 1) {
    const x = ordenTotal.indexOf('X');
    const pareja = ordenTotal[x - 1] === 'O' ? x - 1 : x + 1;
    for (let i = 0; i < n; i++) if (i !== x && i !== pareja) alPiso.add(i);
    out.aviso(`Fórmula pendiente: ${alPiso.size} fija(s) van al piso como fijo de 3"; sus descuentos están por confirmar.`);
  }
  const orden = [...ordenTotal].filter((_, i) => !alPiso.has(i)).join('');

  const { perfiles: P, descuentos: D, herrajes: H } = cfg;
  const W = d.width;
  const A = d.height;
  const conMosq = mosquiteros > 0;

  // Marco: jamba c/mosq arriba y riel s/mosq abajo siempre; jambas s/mosq a los lados
  const tramos = (ref: PerfilRef) => (cfg.partirRiel === false ? 1 : tramosPara(ref, W));
  const horizontal = (uso: string, ref: PerfilRef) => {
    const t = tramos(ref);
    return pieza(t > 1 ? `${uso} (tramo)` : uso, W / t, t, '90');
  };
  out.perfil(P.jambaMosquitero, [horizontal('Jamba superior', P.jambaMosquitero)], 'Marco arriba');
  out.perfil(P.riel, [horizontal('Riel', P.riel)], 'Marco abajo');
  out.perfil(P.jamba, [pieza('Jamba lateral', A - D.jambaLateral, 2, '90')], 'Lados del marco');
  if (conMosq) out.perfil(P.adaptadorMosquitero, [horizontal('Adaptador p/mosquitero', P.adaptadorMosquitero)]);

  // Hojas (todas del mismo ancho, también las que van al piso)
  const base = W / n;
  const nRiel = orden.length;
  const anchoHoja = base - D.horizontal;
  const altoFija = A - D.verticalFija;
  const altoMovil = A - D.verticalMovil;
  const nf = [...orden].filter((c) => c === 'O').length;
  const nm = nRiel - nf;
  out.perfil(P.cabezal, [pieza('Cabezal', anchoHoja, nRiel, '90')], 'Arriba de cada hoja');
  out.perfil(P.zoclo, [pieza('Zoclo', anchoHoja, nRiel, '90')], 'Abajo de cada hoja');

  // Verticales de cada hoja: cerco en las orillas, traslape donde se cruzan dos hojas
  const cuenta = { cercoO: 0, cercoX: 0, traslapeO: 0, traslapeX: 0 };
  const centro = oxxo ? orden.indexOf('XX') : -1;
  for (let i = 0; i < nRiel; i++) {
    for (const lado of [-1, 1]) {
      const j = i + lado;
      const t = orden[i] === 'O' ? 'O' : 'X';
      const esCerco =
        j < 0 ||
        j >= nRiel || // junto a la jamba
        (oxxo && Math.min(i, j) === centro) || // cruce central de la OXXO
        (orden[i] === 'O' && orden[j] === 'O'); // entre dos fijas no hay traslape
      cuenta[`${esCerco ? 'cerco' : 'traslape'}${t}`]++;
    }
  }
  const verticales = (uso: string, o: number, x: number) => [
    ...(o ? [pieza(`${uso} hoja fija`, altoFija, o, '90')] : []),
    ...(x ? [pieza(`${uso} hoja móvil`, altoMovil, x, '90')] : []),
  ];
  if (cuenta.cercoO + cuenta.cercoX) out.perfil(P.cerco, verticales('Cerco', cuenta.cercoO, cuenta.cercoX));
  if (cuenta.traslapeO + cuenta.traslapeX) out.perfil(P.traslape, verticales('Traslape', cuenta.traslapeO, cuenta.traslapeX));
  if (oxxo) out.perfil(P.adaptadorOxxo, [pieza('Adaptador OXXO', altoMovil, 1, '90')], 'Cruce central');

  // Vidrio de las hojas del riel
  const vAncho = Math.max(0, base - D.vidrioAncho);
  const vAlto = Math.max(0, A - D.vidrioAlto);
  let areaVidrio = vAncho * vAlto * nRiel;
  let vinilPiso = 0;

  // Fijas al piso: fijo de 3" del tamaño de su hoja
  if (alPiso.size) {
    const f = piezasFijoTradicional(cfg.fijoPiso, base, A, alPiso.size, ' (fijo de piso)');
    out.perfil(cfg.fijoPiso.perfiles.escalonado, f.escalonado, `${alPiso.size} fijo(s) de piso`);
    out.perfil(cfg.fijoPiso.perfiles.junquillo, f.junquillo);
    areaVidrio += f.vidrio;
    vinilPiso = f.vinil;
  }
  out.vidrio(String(d.vidrio), String(d.grosor), areaVidrio);

  // Mosquitero: horizontal ancho ÷ hojas + 2, vertical alto − 1.8
  if (conMosq) {
    const mH = base + D.mosquiteroHorizontalMas;
    const mV = A - D.mosquiteroVertical;
    out.perfil(P.mosquiteroHorizontal, [pieza('Mosquitero horizontal', mH, 2 * mosquiteros, '90')], `${mosquiteros} mosquitero(s)`);
    out.perfil(P.mosquiteroVertical, [pieza('Mosquitero vertical', mV, 2 * mosquiteros, '90')]);
    out.area('Tela Mosquitera', mH * mV * mosquiteros);
    out.pieza('Unero', mosquiteros);
  }

  // Aditamentos
  out.pieza(H.carretilla, moviles * 2, '2 por hoja móvil');
  out.metros('Vinil', 2 * (vAncho + vAlto) * nRiel + vinilPiso);
  out.metros('Felpa', 2 * (nRiel * anchoHoja + nf * 2 * altoFija + nm * 2 * altoMovil) + 2 * (W + A));
  out.pieza('Pija', H.pijas);
  out.pieza('Taquete', H.pijas);
  out.pieza(H.cierre, moviles, '1 por hoja móvil');
};

/** Fijo de línea tradicional: escalonado en los 4 lados y junquillo alrededor del vidrio. Todo a 90°. */
export interface ConfigFijoTradicional {
  perfiles: { escalonado: PerfilRef; junquillo: PerfilRef };
  descuentos: import('./descuentos').DescuentosFijoTradicional;
  pijas: number;
}

/** Piezas de un fijo tradicional de ancho × alto (también para el fijo de piso de una corrediza). */
const piezasFijoTradicional = (cfg: ConfigFijoTradicional, W: number, A: number, n: number, uso = '') => {
  const D = cfg.descuentos;
  return {
    escalonado: [pieza(`Escalonado horizontal${uso}`, W, 2 * n, '90'), pieza(`Escalonado vertical${uso}`, A, 2 * n, '90')],
    junquillo: [pieza(`Junquillo horizontal${uso}`, W - D.junquilloHorizontal, 2 * n, '90'), pieza(`Junquillo vertical${uso}`, A - D.junquilloVertical, 2 * n, '90')],
    vidrio: Math.max(0, W - D.vidrio) * Math.max(0, A - D.vidrio) * n,
    vinil: 2 * (Math.max(0, W - D.vidrio) + Math.max(0, A - D.vidrio)) * n,
  };
};

export const fijoTradicional = (cfg: ConfigFijoTradicional) => (d: DatosProducto, out: Desglose) => {
  validarMedidas(d, out);
  validarVidrio(d, out);
  if (out.errores.length) return;
  const f = piezasFijoTradicional(cfg, d.width, d.height, 1);
  out.perfil(cfg.perfiles.escalonado, f.escalonado, '4 lados');
  out.perfil(cfg.perfiles.junquillo, f.junquillo);
  out.vidrio(String(d.vidrio), String(d.grosor), f.vidrio);
  out.metros('Vinil', f.vinil);
  out.pieza('Pija', cfg.pijas);
  out.pieza('Taquete', cfg.pijas);
};

// ───────────────────── PUERTA BATIENTE TRADICIONAL (1750 y abatible de 3") ─────────────────────

/**
 * Puerta de una hoja dividida en tableros de abajo hacia arriba, cada uno de vidrio o de duela,
 * con un intermedio a lo ancho entre tableros. Marco arriba (al ancho) y a los lados.
 * Hoja: cercos a los lados, cabezal arriba, zoclo abajo. Todo a 90°.
 * - Tipos: vidrio, duela, vidrio/duela (duela abajo hasta 1 m), vidrio/vidrio (intermedio a 1 m) o especial.
 * - Duela a 1 cara (lisa) o a 2 caras (doble vista): tiras = alto del tablero ÷ ancho visible, hacia arriba.
 *   Se corta como el vidrio, sin junquillo.
 * - Junquillo opcional alrededor de cada vidrio, en una o dos caras.
 */
export interface ConfigPuertaTradicional {
  perfiles: {
    marco: PerfilRef;
    cerco: PerfilRef;
    cabezal: PerfilRef;
    zoclo: PerfilRef;
    intermedio: PerfilRef;
    junquillo?: PerfilRef;
    duela1Cara: PerfilRef;
    duela2Caras: PerfilRef;
  };
  descuentos: import('./descuentos').DescuentosPuertaTradicional;
  /** Caras con junquillo en los vidrios (0 = el vidrio va directo en la hoja). */
  carasJunquillo: number;
  bisagras: number;
  chapa: string;
  pijas: number;
}

export type Tablero = { tipo: 'vidrio' | 'duela'; alto: number };
export const ALTURA_INTERMEDIO = 100;
/** Ancho visible de una duela (cm). */
export const ANCHO_DUELA = 12.5;
/** Tableros con los que empieza una puerta especial. */
export const TABLEROS_ESPECIAL: Tablero[] = [
  { tipo: 'duela', alto: 100 },
  { tipo: 'vidrio', alto: 0 },
];

const PRESETS: Record<string, Tablero['tipo'][]> = {
  vidrio: ['vidrio'],
  duela: ['duela'],
  'vidrio-duela': ['duela', 'vidrio'],
  'vidrio-vidrio': ['vidrio', 'vidrio'],
};

/** Tipo de puerta elegido; las cotizaciones anteriores tenían solo "intermedio". */
export const tipoPuerta = (d: DatosProducto): string => {
  if (typeof d.tipoPuerta === 'string' && (d.tipoPuerta in PRESETS || d.tipoPuerta === 'especial')) return d.tipoPuerta;
  return d.intermedio === true || d.intermedio === 'horizontal' ? 'vidrio-vidrio' : 'vidrio';
};

/** Tableros de abajo hacia arriba con su alto (de hoja, cm). El último toma lo que sobra. */
export const tablerosPuerta = (d: DatosProducto): Tablero[] => {
  const t = tipoPuerta(d);
  const lista: Tablero[] =
    t === 'especial'
      ? (Array.isArray(d.tableros) && d.tableros.length ? (d.tableros as Tablero[]) : TABLEROS_ESPECIAL).map((x) => ({ tipo: x.tipo === 'duela' ? 'duela' : 'vidrio', alto: Number(x.alto) || 0 }))
      : PRESETS[t].map((tipo, i, all) => ({ tipo, alto: i < all.length - 1 ? ALTURA_INTERMEDIO : 0 }));
  const debajo = lista.slice(0, -1).reduce((s, x) => s + x.alto, 0);
  return lista.map((x, i) => (i === lista.length - 1 ? { ...x, alto: d.height - debajo } : x));
};

export const conVidrio = (d: DatosProducto) => tablerosPuerta(d).some((t) => t.tipo === 'vidrio');
export const conDuela = (d: DatosProducto) => tablerosPuerta(d).some((t) => t.tipo === 'duela');

export const describirPuerta = (d: DatosProducto) => {
  const t = tipoPuerta(d);
  const caras = conDuela(d) ? `, duela a ${d.duelaCaras === '2' ? '2 caras' : '1 cara'}` : '';
  if (t === 'especial') return `de ${tablerosPuerta(d).map((x) => x.tipo).join('/')}${caras}`;
  return `de ${t.replace('-', '/')}${caras}`;
};

export const puertaTradicional = (cfg: ConfigPuertaTradicional) => (d: DatosProducto, out: Desglose) => {
  validarMedidas(d, out);
  if (conVidrio(d)) validarVidrio(d, out);
  if (out.errores.length) return;
  const { perfiles: P, descuentos: D } = cfg;
  const W = d.width;
  const A = d.height;
  const tableros = tablerosPuerta(d);
  tableros.forEach((t, i) => {
    if (!(t.alto > 0)) out.error(`Tablero ${i + 1}: el alto debe ser mayor a 0 (los de abajo suman más que la puerta).`);
  });
  if (out.errores.length) return;
  out.aviso('Descuentos de corte pendientes: las piezas salen sin descuento.');

  out.perfil(P.marco, [pieza('Marco superior', W, 1, '90'), pieza('Marco lateral', A - D.marcoLateral, 2, '90')], 'Arriba y lados');
  out.perfil(P.cerco, [pieza('Cerco', A - D.cerco, 2, '90')], 'Lados de la hoja');
  out.perfil(P.cabezal, [pieza('Cabezal', W - D.horizontal, 1, '90')], 'Arriba de la hoja');
  out.perfil(P.zoclo, [pieza('Zoclo', W - D.horizontal, 1, '90')], 'Abajo de la hoja');
  if (tableros.length > 1) {
    let h = 0;
    const alturas = tableros.slice(0, -1).map((t) => (h += t.alto));
    out.perfil(P.intermedio, [pieza('Intermedio', W - D.intermedioHorizontal, tableros.length - 1, '90')], `A ${alturas.join(', ')} cm del piso`);
  }

  // Tableros: el vidrio y la duela se cortan igual (ancho − vidrioAncho); el último absorbe el descuento de alto
  const vw = Math.max(0, W - D.vidrioAncho);
  const altos = tableros.map((t, i) => (i === tableros.length - 1 ? Math.max(0, t.alto - D.vidrioAlto) : t.alto));
  const vidrios = tableros.map((t, i) => [t, altos[i]] as const).filter(([t]) => t.tipo === 'vidrio').map(([, h]) => h);
  const duelas = tableros.map((t, i) => [t, altos[i]] as const).filter(([t]) => t.tipo === 'duela').map(([, h]) => h);

  if (vidrios.length) {
    out.vidrio(String(d.vidrio), String(d.grosor), vidrios.reduce((s, h) => s + vw * h, 0));
    if (P.junquillo && cfg.carasJunquillo > 0) {
      const c = 2 * cfg.carasJunquillo;
      const verticales = new Map<number, number>();
      for (const h of vidrios) verticales.set(h - D.junquilloVertical, (verticales.get(h - D.junquilloVertical) ?? 0) + c);
      out.perfil(
        P.junquillo,
        [pieza('Junquillo horizontal', vw - D.junquilloHorizontal, c * vidrios.length, '90'), ...[...verticales].map(([largo, n]) => pieza('Junquillo vertical', largo, n, '90'))],
        `${vidrios.length} vidrio(s), ${cfg.carasJunquillo} cara(s)`,
      );
    }
    out.metros('Vinil', vidrios.reduce((s, h) => s + 2 * (vw + h), 0));
  }
  if (duelas.length) {
    const dosCaras = d.duelaCaras === '2';
    const tiras = duelas.reduce((s, h) => s + Math.ceil(h / ANCHO_DUELA - 1e-9), 0);
    out.perfil(dosCaras ? P.duela2Caras : P.duela1Cara, [pieza('Duela', vw, tiras, '90')], `${dosCaras ? '2 caras' : '1 cara'}, ${ANCHO_DUELA} cm cada una`);
  }
  out.pieza('Bisagra', cfg.bisagras);
  out.pieza(cfg.chapa, 1);
  out.pieza('Pija', cfg.pijas);
  out.pieza('Taquete', cfg.pijas);
};

// ─────────────────────────────── PROYECCIÓN S-35 ───────────────────────────────

/**
 * Contramarco y marco colonial (la hoja) en los 4 lados a 45°. Operador de brazo largo, 2 bisagras Eurovent y cierre final opcional.
 * Mosquitero opcional: solera en los 4 lados a 45°, tela y vinil cola de rata alrededor.
 */
export interface ConfigProyeccionS35 {
  perfiles: { contramarco: PerfilRef; marco: PerfilRef; mosquitero: PerfilRef };
  descuentos: import('./descuentos').DescuentosProyeccionS35;
  pijas: number;
}

export const proyeccionS35 = (cfg: ConfigProyeccionS35) => (d: DatosProducto, out: Desglose) => {
  validarMedidas(d, out);
  validarVidrio(d, out);
  if (out.errores.length) return;
  const { perfiles: P, descuentos: D } = cfg;
  const W = d.width;
  const A = d.height;
  const lados = (uso: string, w: number, a: number) => [pieza(`${uso} horizontal`, w, 2, '45'), pieza(`${uso} vertical`, a, 2, '45')];
  out.perfil(P.contramarco, lados('Contramarco', W - D.contramarco, A - D.contramarco), '4 lados');
  out.perfil(P.marco, lados('Marco', W - D.marco, A - D.marco), '4 lados');
  const vw = Math.max(0, W - D.vidrioAncho);
  const vh = Math.max(0, A - D.vidrioAlto);
  out.vidrio(String(d.vidrio), String(d.grosor), vw * vh);
  out.metros('Vinil', 2 * (vw + vh));
  out.pieza('Operador de Brazo Largo', 1);
  out.pieza('Bisagra Eurovent', 2);
  if (bool(d.cierreFinal)) out.pieza('Cierre Final', 1);
  if (numMosquiteros(d) > 0) {
    const mw = W - D.mosquitero;
    const mh = A - D.mosquitero;
    out.perfil(P.mosquitero, lados('Mosquitero', mw, mh), 'Mosquitero, 4 lados');
    out.area('Tela Mosquitera', mw * mh);
    out.metros('Vinil Cola de Rata', 2 * (mw + mh));
  }
  out.pieza('Pija', cfg.pijas);
  out.pieza('Taquete', cfg.pijas);
};

// ─────────────────────────────── CORREDIZA 3800 (Euroalum) ───────────────────────────────

/**
 * Corrediza de la serie 3800, según Indalum. Todo a 90°.
 * - Marco: riel arriba y abajo (ancho − 2.5) y jambas a los lados (alto completo).
 *   2 carriles → riel doble y jamba doble; 3 → riel triple y jamba triple; más de 3 no se puede.
 * - Hoja: zoclo y cabezal (mismo perfil) a lo ancho de la hoja; cerco en las orillas y traslape en los cruces, alto − 6.8.
 *   Entre dos fijas juntas va cerco, no traslape. OXXO: cercos al centro y adaptador OXXO.
 * - Mosquitero (no ocupa carril): cabezal de mosquitero, guía y hoja mosquitero con tela.
 * - Hoja duo: perfiles duo y doble vidrio.
 */
export interface ConfigCorrediza3800 {
  perfiles: {
    riel: PerfilRef;
    rielTriple: PerfilRef;
    jamba: PerfilRef;
    jambaTriple: PerfilRef;
    horizontal: PerfilRef;
    horizontalDuo: PerfilRef;
    cerco: PerfilRef;
    cercoDuo: PerfilRef;
    traslape: PerfilRef;
    traslapeDuo: PerfilRef;
    adaptadorOxxo: PerfilRef;
    cabezalMosquitero: PerfilRef;
    guiaMosquitero: PerfilRef;
    hojaMosquitero: PerfilRef;
  };
  descuentos: import('./descuentos').DescuentosCorrediza3800;
  herrajes: ConfigCorrediza['herrajes'];
  partirRiel?: boolean;
}

export const corrediza3800 = (cfg: ConfigCorrediza3800, oxxo: boolean) => (d: DatosProducto, out: Desglose) => {
  validarMedidas(d, out);
  validarVidrio(d, out);
  const fijas = num(d.hojasFijas);
  const moviles = num(d.hojasMoviles);
  const n = fijas + moviles;
  if (moviles < 1) out.error('Debe haber al menos 1 hoja móvil.');
  if (n < 2) out.error('Una corrediza necesita al menos 2 hojas.');
  if (oxxo && (moviles < 2 || moviles % 2 !== 0)) out.error('Una OXXO lleva el mismo número de hojas móviles de cada lado (2, 4 o 6).');
  const mosquiteros = numMosquiteros(d);
  if (mosquiteros > moviles) out.error('No puede haber más mosquiteros que hojas móviles.');
  if (out.errores.length) return;
  const orden = ordenHojas(d, oxxo);
  const carriles = carrilesCorrediza(orden, oxxo, 0); // el mosquitero va en su guía, no en el riel
  if (carriles > 3) return out.error(`${orden} necesita ${carriles} carriles y la serie 3800 llega a riel triple (3).`);

  const { perfiles: P, descuentos: D, herrajes: H } = cfg;
  const W = d.width;
  const A = d.height;
  const triple = carriles === 3;
  const duo = bool(d.duo);

  // Marco
  const riel = triple ? P.rielTriple : P.riel;
  const largoRiel = W - D.riel;
  const t = cfg.partirRiel === false ? 1 : tramosPara(riel, largoRiel);
  out.perfil(riel, [pieza(t > 1 ? 'Riel (tramo)' : 'Riel', largoRiel / t, 2 * t, '90')], `${triple ? 'Riel triple' : 'Riel doble'} arriba y abajo${t > 1 ? `, partido en ${t} tramos` : ''}`);
  out.perfil(triple ? P.jambaTriple : P.jamba, [pieza('Jamba', A, 2, '90')], 'Lados');

  // Hojas: el vidrio pierde 6.2 cm más por hoja después de 2; la hoja guarda con él la diferencia de 2 hojas
  const vidrioHoja = (W - D.vidrioAncho2 - D.vidrioPorHoja * (n - 2)) / n;
  const anchoHoja = vidrioHoja + (D.vidrioAncho2 - D.horizontal2) / 2;
  const alto = A - D.vertical;
  out.perfil(duo ? P.horizontalDuo : P.horizontal, [pieza('Zoclo y cabezal', anchoHoja, 2 * n, '90')], `${n} hojas${duo ? ' duo' : ''}`);
  let cercos = 0;
  let traslapes = 0;
  const centro = oxxo ? orden.indexOf('XX') : -1;
  for (let i = 0; i < n; i++) {
    for (const lado of [-1, 1]) {
      const j = i + lado;
      if (j < 0 || j >= n || (oxxo && Math.min(i, j) === centro) || (orden[i] === 'O' && orden[j] === 'O')) cercos++;
      else traslapes++;
    }
  }
  out.perfil(duo ? P.cercoDuo : P.cerco, [pieza('Cerco', alto, cercos, '90')]);
  if (traslapes) out.perfil(duo ? P.traslapeDuo : P.traslape, [pieza('Traslape', alto, traslapes, '90')]);
  if (oxxo) out.perfil(P.adaptadorOxxo, [pieza('Adaptador OXXO', alto, 1, '90')], 'Cruce central');

  // Vidrio
  const vAncho = Math.max(0, vidrioHoja);
  const vAlto = Math.max(0, A - D.vidrioAlto);
  out.vidrio(String(d.vidrio), String(d.grosor), vAncho * vAlto * n * (duo ? 2 : 1));

  // Mosquitero: cabezal y guía una vez; hoja mosquitero por cada mosquitero
  if (mosquiteros > 0) {
    out.perfil(P.cabezalMosquitero, [pieza('Cabezal mosquitero', W, 1, '90')]);
    out.perfil(P.guiaMosquitero, [pieza('Guía mosquitero horizontal', W, 1, '45'), pieza('Guía mosquitero vertical', A - D.guiaMosquitero, 2, '45-90')]);
    const mw = W / n + D.mosquiteroAnchoMas;
    const mh = A - D.mosquiteroAlto;
    out.perfil(P.hojaMosquitero, cuadro('Mosquitero', mw, mh, mosquiteros), `${mosquiteros} mosquitero(s)`);
    out.area('Tela Mosquitera', mw * mh * mosquiteros);
    out.pieza('Unero', mosquiteros);
  }

  // Aditamentos
  const perimetroHojas = 2 * (anchoHoja + alto) * n;
  out.pieza(H.carretilla, moviles * 2, '2 por hoja móvil');
  out.metros('Vinil', 2 * (vAncho + vAlto) * n * (duo ? 2 : 1));
  out.metros('Felpa', perimetroHojas * 2 + 2 * (W + A));
  out.pieza('Pija', H.pijas);
  out.pieza('Taquete', H.pijas);
  out.pieza('Kit de Topes', Math.ceil(n / 2));
  out.pieza(H.cierre, moviles, '1 por hoja móvil');
};
