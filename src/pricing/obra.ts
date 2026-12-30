/** Desglose consolidado de varias ventanas y lista de piezas de perfil a cortar. */
import type { LineaDesglose, TipoCorte } from './breakdown';
import { calcularPrecio, getTipo } from './catalog';

/** Lo mínimo que se necesita de un producto de la cotización. */
export interface ProductoObra {
  id: string;
  tipoId: string;
  width: number;
  height: number;
  cantidad: number;
  datos: Record<string, unknown>;
}

export interface LineaTotal extends Omit<LineaDesglose, 'piezas' | 'nota' | 'medida'> {
  /** Solo perfiles. */
  color?: string;
  /** Solo perfiles: equivalente en tiras completas, sin contar merma. */
  tiras?: number;
}

export interface PiezaCorte {
  perfil: string;
  color: string;
  /** Clave de la ventana: V1, V2… */
  ventana: string;
  uso: string;
  /** cm, punta a punta, redondeado al milímetro. */
  largo: number;
  cantidad: number;
  corte: TipoCorte;
}

export interface DesgloseObra {
  lineas: LineaTotal[];
  total: number;
  piezas: PiezaCorte[];
  /** Claves de ventanas que ya no se pueden calcular (por ejemplo, un tipo eliminado). */
  conError: string[];
}

const ORDEN = { perfil: 0, vidrio: 1, aditamento: 2 };
const colorDe = (p: ProductoObra) => String(p.datos.color ?? '').toLowerCase();

/** Clave de cada ventana según su posición en la obra completa (no en la selección). */
export const clavesVentana = (productos: { id: string }[]) => new Map(productos.map((p, i) => [p.id, `V${i + 1}`]));

/** Suma el desglose de los productos elegidos, multiplicado por su cantidad, con los precios actuales. */
export const desglosarObra = (productos: ProductoObra[], seleccion: ReadonlySet<string>): DesgloseObra => {
  const claves = clavesVentana(productos);
  const lineas = new Map<string, LineaTotal>();
  const medidas = new Map<LineaTotal, number>();
  const piezas: PiezaCorte[] = [];
  const conError: string[] = [];
  let total = 0;

  for (const p of productos) {
    if (!seleccion.has(p.id)) continue;
    const ventana = claves.get(p.id)!;
    const tipo = getTipo(p.tipoId);
    const r = tipo && calcularPrecio(tipo, { ...p.datos, width: p.width, height: p.height });
    if (!r || r.errores.length) {
      conError.push(ventana);
      continue;
    }
    total += r.total * p.cantidad;
    for (const l of r.lineas) {
      const color = l.tipo === 'perfil' ? (l.color ?? colorDe(p)) : undefined;
      const k = [l.tipo, l.concepto, l.unidad, color ?? ''].join('|');
      const previa = lineas.get(k);
      if (previa) {
        previa.cantidad += l.cantidad * p.cantidad;
        previa.importe += l.importe * p.cantidad;
      } else {
        lineas.set(k, {
          tipo: l.tipo,
          concepto: l.concepto,
          unidad: l.unidad,
          estado: l.estado,
          color,
          cantidad: l.cantidad * p.cantidad,
          importe: l.importe * p.cantidad,
        });
        if (l.medida) medidas.set(lineas.get(k)!, l.medida);
      }
      for (const z of l.piezas ?? []) {
        piezas.push({
          perfil: l.concepto,
          color: color ?? '',
          ventana,
          uso: z.uso,
          largo: Math.round(z.largo * 10) / 10,
          cantidad: z.cantidad * p.cantidad,
          corte: z.corte,
        });
      }
    }
  }

  const salida = [...lineas.values()].sort((a, b) => ORDEN[a.tipo] - ORDEN[b.tipo] || a.concepto.localeCompare(b.concepto, 'es'));
  for (const l of salida) {
    l.cantidad = Math.round(l.cantidad * 100) / 100;
    const medida = medidas.get(l);
    if (medida) l.tiras = l.cantidad / medida;
  }
  return { lineas: salida, total: Math.round(total * 100) / 100, piezas, conError };
};
