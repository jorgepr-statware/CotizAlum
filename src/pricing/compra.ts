/**
 * Costo de la obra comprando tiras enteras de perfil (según el plan de cortes), en lugar de
 * cobrar solo los centímetros que usa cada ventana.
 *
 * - Cada tira cuesta su largo × el precio por cm del perfil y color (una de 4.60 = 4.60/6.10 de la de 6.10).
 * - Los sobrantes de inventario que usa el plan se valoran igual, pero se reportan aparte
 *   ("ahorro": lo que no se tiene que comprar).
 * - Vidrio y aditamentos no cambian.
 * - Piezas que no caben en ninguna tira se cobran a su largo, como en el cálculo lineal.
 */
import type { PlanCortes } from './cortes';
import { calcularPrecio, getTipo } from './catalog';
import type { DesgloseObra, ProductoObra } from './obra';

export interface CostoPerfil {
  perfil: string;
  color: string;
  /** Precio por cm de tira (0 si el perfil no tiene precio). */
  precioCm: number;
  lineal: number;
  comprado: number;
  sobrantes: number;
}

export interface CostoCompra {
  perfiles: CostoPerfil[];
  /** Perfiles cobrados por centímetro usado (el cálculo de cada ventana). */
  perfilesLineal: number;
  /** Tiras nuevas que hay que comprar. */
  comprado: number;
  /** Valor de los sobrantes de inventario que usa el plan. */
  sobrantes: number;
  /** comprado + sobrantes + piezas que no caben. */
  perfilesCompra: number;
  /** Lo que cuesta la merma: perfilesCompra − perfilesLineal. */
  merma: number;
  /** Vidrio y aditamentos. */
  otros: number;
  /** Costo de la obra por centímetro usado (= suma de los costos de cada ventana). */
  totalLineal: number;
  /** Costo de la obra con tiras enteras: perfilesCompra + otros. */
  totalCompra: number;
  /** Algún perfil sin precio: el resultado está incompleto. */
  incompleto: boolean;
}

const r2 = (n: number) => Math.round(n * 100) / 100;

export const costoCompra = (desglose: DesgloseObra, plan: PlanCortes): CostoCompra => {
  const perfiles: CostoPerfil[] = [];
  let incompleto = false;
  for (const l of desglose.lineas) {
    if (l.tipo !== 'perfil') continue;
    const precioCm = l.cantidad > 0 && l.estado === 'ok' ? l.importe / l.cantidad : 0;
    if (l.estado !== 'ok') incompleto = true;
    const g = plan.grupos.find((x) => x.perfil === l.concepto && x.color === (l.color ?? ''));
    const comprado = g ? g.comprar.reduce((s, c) => s + c.largo * c.cantidad, 0) * precioCm : l.importe;
    const sobrantes = g ? g.tiras.reduce((s, t) => s + (t.sobrante ? t.largo * t.repetir : 0), 0) * precioCm : 0;
    const noCaben = g ? g.noCaben.reduce((s, p) => s + p.largo * p.cantidad, 0) * precioCm : 0;
    perfiles.push({ perfil: l.concepto, color: l.color ?? '', precioCm, lineal: l.importe, comprado: comprado + noCaben, sobrantes });
  }
  const suma = (f: (p: CostoPerfil) => number) => r2(perfiles.reduce((s, p) => s + f(p), 0));
  const perfilesLineal = suma((p) => p.lineal);
  const comprado = suma((p) => p.comprado);
  const sobrantes = suma((p) => p.sobrantes);
  const perfilesCompra = r2(comprado + sobrantes);
  const otros = r2(desglose.lineas.filter((l) => l.tipo !== 'perfil').reduce((s, l) => s + l.importe, 0));
  return {
    perfiles,
    perfilesLineal,
    comprado,
    sobrantes,
    perfilesCompra,
    merma: r2(perfilesCompra - perfilesLineal),
    otros,
    totalLineal: r2(perfilesLineal + otros),
    totalCompra: r2(perfilesCompra + otros),
    incompleto,
  };
};

/**
 * Costo unitario de cada producto si se cobra el aluminio en tiras enteras.
 * La merma de la obra (perfilesCompra − perfilesLineal) se reparte según el aluminio
 * que usa cada producto (costo de perfiles × cantidad). Vidrio y aditamentos no cambian.
 * `compra` debe venir de un plan sin sobrantes de inventario: todo el aluminio como nuevo.
 * Productos que ya no se pueden calcular se quedan con su costo.
 */
export const costosConTiras = <T extends ProductoObra & { precioUnitario: number }>(items: T[], compra: CostoCompra): T[] => {
  const perfiles = items.map((p) => {
    const tipo = getTipo(p.tipoId);
    const r = tipo && calcularPrecio(tipo, { ...p.datos, width: p.width, height: p.height });
    if (!r || r.errores.length) return 0;
    return r.lineas.filter((l) => l.tipo === 'perfil').reduce((s, l) => s + l.importe, 0) * p.cantidad;
  });
  const total = perfiles.reduce((s, x) => s + x, 0);
  const merma = Math.max(0, compra.merma);
  return items.map((p, i) => {
    if (!total || !perfiles[i] || p.cantidad <= 0) return p;
    const parte = (merma * perfiles[i]) / total / p.cantidad;
    return { ...p, precioUnitario: r2(p.precioUnitario + parte) };
  });
};
