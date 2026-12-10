/**
 * Acumulador del desglose de un producto: cada perfil, vidrio y aditamento
 * se agrega como una línea con su cantidad e importe. Así el precio final es
 * auditable y se detectan precios pendientes (=1) o piezas que no existen en los JSON.
 */
import { PRECIO_PENDIENTE, findAditamento, findPerfil, findVidrio } from './prices';

export type LineaTipo = 'perfil' | 'vidrio' | 'aditamento';
export type LineaEstado = 'ok' | 'pendiente' | 'no-encontrado';

export interface LineaDesglose {
  tipo: LineaTipo;
  concepto: string;
  cantidad: number;
  unidad: 'cm' | 'm' | 'm²' | 'pza';
  importe: number;
  estado: LineaEstado;
  nota?: string;
}

export interface ResultadoPrecio {
  total: number;
  lineas: LineaDesglose[];
  /** Mensajes de validación (medidas inválidas, etc.). Si hay errores el total es 0. */
  errores: string[];
}

const round2 = (n: number) => Math.round(n * 100) / 100;

export class Desglose {
  lineas: LineaDesglose[] = [];
  errores: string[] = [];

  constructor(private color: string) {}

  error(msg: string) {
    this.errores.push(msg);
  }

  /** Perfil de aluminio. `cm` = longitud total requerida. Precio = precioTira / medidaTira * cm. */
  perfil(nombre: string, cm: number, nota?: string) {
    if (cm <= 0) return;
    const p = findPerfil(nombre);
    if (!p) {
      this.lineas.push({ tipo: 'perfil', concepto: nombre, cantidad: cm, unidad: 'cm', importe: 0, estado: 'no-encontrado', nota });
      return;
    }
    const precioTira = p[this.color];
    if (typeof precioTira !== 'number') {
      this.lineas.push({ tipo: 'perfil', concepto: nombre, cantidad: cm, unidad: 'cm', importe: 0, estado: 'no-encontrado', nota: `Sin precio para color ${this.color}` });
      return;
    }
    this.lineas.push({
      tipo: 'perfil',
      concepto: p.nombre,
      cantidad: round2(cm),
      unidad: 'cm',
      importe: (precioTira / p.medida) * cm,
      estado: precioTira === PRECIO_PENDIENTE ? 'pendiente' : 'ok',
      nota,
    });
  }

  /** Vidrio. `areaCm2` en cm². Precio JSON por m². */
  vidrio(tipo: string, grosor: string | number, areaCm2: number) {
    if (areaCm2 <= 0) return;
    const concepto = `Vidrio ${tipo} ${grosor} mm`;
    const v = findVidrio(tipo);
    const precio = v ? v[String(grosor)] : undefined;
    const m2 = areaCm2 / 10000;
    if (typeof precio !== 'number') {
      this.lineas.push({ tipo: 'vidrio', concepto, cantidad: round2(m2), unidad: 'm²', importe: 0, estado: 'no-encontrado' });
      return;
    }
    this.lineas.push({
      tipo: 'vidrio',
      concepto,
      cantidad: round2(m2),
      unidad: 'm²',
      importe: precio * m2,
      estado: precio === PRECIO_PENDIENTE ? 'pendiente' : 'ok',
    });
  }

  private aditamento(nombre: string, cantidad: number, unidad: LineaDesglose['unidad'], nota?: string) {
    if (cantidad <= 0) return;
    const a = findAditamento(nombre);
    if (!a) {
      this.lineas.push({ tipo: 'aditamento', concepto: nombre, cantidad, unidad, importe: 0, estado: 'no-encontrado', nota });
      return;
    }
    this.lineas.push({
      tipo: 'aditamento',
      concepto: a.nombre,
      cantidad: round2(cantidad),
      unidad,
      importe: a.precio * cantidad,
      estado: a.precio === PRECIO_PENDIENTE ? 'pendiente' : 'ok',
      nota,
    });
  }

  /** Aditamento por pieza. */
  pieza(nombre: string, cantidad: number, nota?: string) {
    this.aditamento(nombre, cantidad, 'pza', nota);
  }

  /** Aditamento por metro lineal (felpa, vinil). Recibe cm. */
  metros(nombre: string, cm: number, nota?: string) {
    this.aditamento(nombre, cm / 100, 'm', nota);
  }

  /** Aditamento por m² (tela mosquitera). Recibe cm². */
  area(nombre: string, cm2: number, nota?: string) {
    this.aditamento(nombre, cm2 / 10000, 'm²', nota);
  }

  resultado(): ResultadoPrecio {
    if (this.errores.length) return { total: 0, lineas: [], errores: this.errores };
    const total = this.lineas.reduce((s, l) => s + l.importe, 0);
    return { total: round2(total), lineas: this.lineas, errores: [] };
  }
}
