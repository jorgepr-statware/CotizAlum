/**
 * Precio de venta de la cotización a partir del costo de cada ventana.
 *
 * - Utilidad general: % sobre el costo (precio = costo × (1 + %/100)).
 * - Cada ventana puede usar la general, un % propio (sigue al costo) o un precio fijo
 *   (no cambia aunque cambien la utilidad general o el costo).
 * - Extra (mano de obra, operación…): monto que se reparte por pieza entre las ventanas sin precio fijo
 *   y se suma al costo antes de la utilidad (precio = (costo + extra) × (1 + %/100)).
 *   No aparece por separado en el PDF: va dentro del precio unitario.
 * - Descuento a la obra: monto o % sobre el subtotal, antes del IVA. Sí aparece en el PDF.
 * - Costo base (por obra): el costo por centímetro usado de cada ventana, o el costo comprando todo el
 *   aluminio en tiras enteras nuevas (ver costosConTiras en compra.ts). La utilidad se aplica sobre el elegido.
 * - Sin redondeo: solo a centavos.
 */

export type CostoBase = 'usado' | 'tiras';

export type AjusteVenta = { modo: 'general' } | { modo: 'porcentaje'; valor: number } | { modo: 'fijo'; precio: number };

export interface ConfigVenta {
  /** % de utilidad general sobre el costo. */
  utilidad: number;
  /** Ajuste por id de producto. Si no hay, usa la utilidad general. */
  ajustes: Record<string, AjusteVenta>;
  iva: boolean;
  vigenciaDias: number;
  folio: string;
  /** Texto del final de la cotización. Líneas en MAYÚSCULAS = título; líneas que empiezan con "-" o "•" = viñeta. */
  condiciones: string;
  firma: string;
  /** Monto extra oculto que se reparte entre las piezas sin precio fijo. */
  extra: number;
  /** Descuento sobre el subtotal, antes del IVA. */
  descuento: { modo: 'porcentaje' | 'monto'; valor: number };
  /** Sobre qué costo se aplica la utilidad. */
  costoBase: CostoBase;
}

export const TASA_IVA = 0.16;

export const CONDICIONES_INICIALES = `Los precios incluyen costo de materiales, fletes, mano de obra para la fabricación e instalación.

PAGOS
Se requiere el 60% de anticipo quedando el restante en avances de obra:
- 15% al iniciar instalación en obra
- 20% al concluir con el 75% de instalación en obra
- 5% al concluir con instalación en obra

SELLADO
Estamos considerando la utilización de acrilastic marca Pensilvania, en aperturas máximas de 5 mm. Boquillas que excedan los 5 mm son responsabilidad del constructor.

TIEMPO DE EJECUCIÓN
Adaptable a calendario de obra.

- Todos nuestros materiales son de primera calidad: aluminio marca INDALUM, cristales marca SAINT-GOBAIN.
- Garantía total por 1 año (no incluye cristales ni tela mosquitero).
- Las garantías aplican al liquidar el 100% del pago.
- Mientras el presente presupuesto no haya sido aceptado, los precios están sujetos a cambio sin previo aviso.
- No incluye limpieza de aluminio y cristales instalados en obra.
- Los tiempos de entrega están sujetos a la entrega de medidas reales para fabricar y a los pagos de anticipos y avances; cualquier atraso en estos puntos modifica el tiempo de entrega.

Sin más por el momento y en espera de vernos favorecidos con su decisión, quedamos a sus órdenes.`;

export const ventaInicial = (): ConfigVenta => ({
  utilidad: 0,
  ajustes: {},
  iva: true,
  vigenciaDias: 15,
  folio: '',
  condiciones: CONDICIONES_INICIALES,
  firma: 'Paulo Perez Riebeling',
  extra: 0,
  descuento: { modo: 'porcentaje', valor: 0 },
  costoBase: 'usado',
});

const r2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;
const finito = (n: number) => (Number.isFinite(n) ? n : 0);

/** Precio de venta unitario de un producto. */
export const precioVenta = (costo: number, ajuste: AjusteVenta | undefined, utilidad: number) => {
  if (ajuste?.modo === 'fijo') return r2(Math.max(0, finito(ajuste.precio)));
  const pct = ajuste?.modo === 'porcentaje' ? ajuste.valor : utilidad;
  return r2(Math.max(0, costo * (1 + finito(pct) / 100)));
};

export interface LineaVenta {
  id: string;
  costo: number;
  cantidad: number;
  /** Precio de venta unitario: (costo + extra) con la utilidad. */
  unitario: number;
  /** Parte del extra que lleva cada pieza (0 si tiene precio fijo). */
  extra: number;
  importe: number;
  /** Utilidad sobre costo + extra, en % (null si es 0). */
  utilidadReal: number | null;
}

export interface TotalesVenta {
  lineas: LineaVenta[];
  costo: number;
  /** Extra repartido entre las piezas sin precio fijo. */
  extra: number;
  /** Piezas que reciben extra (las que no tienen precio fijo). */
  piezasConExtra: number;
  /** Suma de importes, antes del descuento. */
  subtotal: number;
  descuento: number;
  /** Subtotal − descuento: la base del IVA. */
  baseIva: number;
  iva: number;
  total: number;
  /** Utilidad de la obra: lo que queda después de costo, extra y descuento. */
  utilidad: number;
  /** La misma utilidad, en % sobre costo + extra. */
  utilidadReal: number | null;
}

export const calcularVenta = (items: { id: string; precioUnitario: number; cantidad: number }[], cfg: ConfigVenta): TotalesVenta => {
  const fijo = (id: string) => cfg.ajustes[id]?.modo === 'fijo';
  const piezasConExtra = items.reduce((s, i) => s + (fijo(i.id) ? 0 : i.cantidad), 0);
  const extraTotal = Math.max(0, finito(cfg.extra ?? 0));
  const porPieza = piezasConExtra > 0 ? extraTotal / piezasConExtra : 0;

  const lineas = items.map((i) => {
    const extra = fijo(i.id) ? 0 : porPieza;
    const costoTotal = i.precioUnitario + extra;
    const unitario = precioVenta(costoTotal, cfg.ajustes[i.id], cfg.utilidad);
    return {
      id: i.id,
      costo: i.precioUnitario,
      cantidad: i.cantidad,
      unitario,
      extra,
      importe: r2(unitario * i.cantidad),
      utilidadReal: costoTotal > 0 ? (unitario / costoTotal - 1) * 100 : null,
    };
  });
  const costo = r2(lineas.reduce((s, l) => s + l.costo * l.cantidad, 0));
  const subtotal = r2(lineas.reduce((s, l) => s + l.importe, 0));
  const extra = r2(lineas.reduce((s, l) => s + l.extra * l.cantidad, 0));
  const d = cfg.descuento ?? { modo: 'porcentaje', valor: 0 };
  const pedido = d.modo === 'porcentaje' ? (subtotal * finito(d.valor)) / 100 : finito(d.valor);
  const descuento = r2(Math.min(subtotal, Math.max(0, pedido)));
  const baseIva = r2(subtotal - descuento);
  const iva = cfg.iva ? r2(baseIva * TASA_IVA) : 0;
  const utilidad = r2(baseIva - costo - extra);
  return {
    lineas,
    costo,
    extra,
    piezasConExtra,
    subtotal,
    descuento,
    baseIva,
    iva,
    total: r2(baseIva + iva),
    utilidad,
    utilidadReal: costo + extra > 0 ? (utilidad / (costo + extra)) * 100 : null,
  };
};

// ── Cantidad con letra ──
const UNIDADES = ['', 'uno', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez', 'once', 'doce', 'trece', 'catorce', 'quince', 'dieciséis', 'diecisiete', 'dieciocho', 'diecinueve', 'veinte', 'veintiuno', 'veintidós', 'veintitrés', 'veinticuatro', 'veinticinco', 'veintiséis', 'veintisiete', 'veintiocho', 'veintinueve'];
const DECENAS = ['', '', '', 'treinta', 'cuarenta', 'cincuenta', 'sesenta', 'setenta', 'ochenta', 'noventa'];
const CENTENAS = ['', 'ciento', 'doscientos', 'trescientos', 'cuatrocientos', 'quinientos', 'seiscientos', 'setecientos', 'ochocientos', 'novecientos'];

/** 0–999 en letra. `apocope`: "un"/"veintiún" (antes de mil, millones, pesos). */
const centenas = (n: number, apocope: boolean): string => {
  if (n === 100) return 'cien';
  const c = Math.floor(n / 100);
  const r = n % 100;
  let resto = '';
  if (r < 30) resto = UNIDADES[r];
  else resto = DECENAS[Math.floor(r / 10)] + (r % 10 ? ` y ${UNIDADES[r % 10]}` : '');
  if (apocope) resto = resto.replace(/uno$/, 'ún').replace(/^ún$/, 'un').replace(/ y ún$/, ' y un');
  return [CENTENAS[c], resto].filter(Boolean).join(' ');
};

/** Entero en letra, con "un" apocopado al final (para "un peso", "veintiún pesos"). */
export const enteroALetras = (n: number): string => {
  n = Math.floor(Math.abs(n));
  if (n === 0) return 'cero';
  const partes: string[] = [];
  const millones = Math.floor(n / 1_000_000);
  const miles = Math.floor((n % 1_000_000) / 1000);
  const resto = n % 1000;
  if (millones) partes.push(millones === 1 ? 'un millón' : `${enteroALetras(millones)} millones`);
  if (miles) partes.push(miles === 1 ? 'mil' : `${centenas(miles, true)} mil`);
  if (resto) partes.push(centenas(resto, true));
  return partes.join(' ');
};

/** "ONCE MILLONES CIEN MIL TRESCIENTOS OCHENTA Y SIETE PESOS 13/100 M.N." */
export const importeConLetra = (monto: number) => {
  const centavos = Math.round(Math.abs(monto) * 100);
  const pesos = Math.floor(centavos / 100);
  const letras = enteroALetras(pesos);
  const de = /(millón|millones)$/.test(letras) ? ' de' : '';
  return `${letras}${de} ${pesos === 1 ? 'peso' : 'pesos'} ${String(centavos % 100).padStart(2, '0')}/100 M.N.`.toUpperCase();
};

/** Folio consecutivo: COT-2026-001. */
export const formatoFolio = (anio: number, n: number) => `COT-${anio}-${String(n).padStart(3, '0')}`;
