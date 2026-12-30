/**
 * Acumulador del desglose de un producto: cada perfil, vidrio y aditamento
 * se agrega como una línea con su cantidad e importe. Así el precio final es
 * auditable y se detectan precios pendientes (=1) o piezas que no existen en los JSON.
 */
import { PRECIO_PENDIENTE, findAditamento, findPerfil, findVidrio, nombrePerfil, type PerfilRef } from './prices';

export type LineaTipo = 'perfil' | 'vidrio' | 'aditamento';
export type LineaEstado = 'ok' | 'pendiente' | 'no-encontrado';

/** Corte de los extremos: '45' = ambos a inglete, '90' = ambos rectos, '45-90' = uno y uno. */
export type TipoCorte = '45' | '90' | '45-90';

/** Pieza real de perfil. `largo` en cm, medido punta a punta (lado largo del inglete). */
export interface PiezaPerfil {
  uso: string;
  largo: number;
  cantidad: number;
  corte: TipoCorte;
}

export interface LineaDesglose {
  tipo: LineaTipo;
  concepto: string;
  cantidad: number;
  unidad: 'cm' | 'm' | 'm²' | 'pza';
  importe: number;
  estado: LineaEstado;
  nota?: string;
  /** Solo perfiles: largo de la tira (cm). */
  medida?: number;
  /** Solo perfiles: piezas a cortar. Su suma es `cantidad`. */
  piezas?: PiezaPerfil[];
  /** Solo perfiles con un color distinto al del producto (ej. moldura unión siempre natural). */
  color?: string;
}

export interface ResultadoPrecio {
  total: number;
  lineas: LineaDesglose[];
  /** Mensajes de validación (medidas inválidas, etc.). Si hay errores el total es 0. */
  errores: string[];
  /** Avisos que no impiden cotizar (ej. fórmula pendiente de confirmar). */
  avisos?: string[];
}

const round2 = (n: number) => Math.round(n * 100) / 100;

export class Desglose {
  lineas: LineaDesglose[] = [];
  errores: string[] = [];
  avisos: string[] = [];

  constructor(private color: string) {}

  error(msg: string) {
    this.errores.push(msg);
  }

  /** Aviso que se muestra pero deja cotizar. */
  aviso(msg: string) {
    if (!this.avisos.includes(msg)) this.avisos.push(msg);
  }

  /** Perfil de aluminio. Recibe las piezas a cortar. Precio = precioTira / medidaTira * suma de largos (cm). */
  perfil(ref: PerfilRef, todas: PiezaPerfil[], nota?: string, colorPropio?: string) {
    const color = colorPropio ?? this.color;
    const extra = colorPropio ? { color: colorPropio } : {};
    const piezas = todas.filter((x) => x.cantidad > 0 && x.largo > 0);
    const cm = piezas.reduce((s, x) => s + x.largo * x.cantidad, 0);
    if (cm <= 0) return;
    const p = findPerfil(ref);
    if (!p) {
      const concepto = typeof ref === 'number' ? `Clave ${ref}` : ref;
      const motivo = typeof ref === 'number' ? 'La clave no está en la lista de precios' : 'Sin clave del proveedor asignada';
      this.lineas.push({ tipo: 'perfil', concepto, cantidad: round2(cm), unidad: 'cm', importe: 0, estado: 'no-encontrado', nota: motivo, piezas, ...extra });
      return;
    }
    const precioTira = p.precios[color];
    if (typeof precioTira !== 'number') {
      this.lineas.push({ tipo: 'perfil', concepto: nombrePerfil(p), cantidad: round2(cm), unidad: 'cm', importe: 0, estado: 'no-encontrado', nota: `Sin precio para color ${color}`, medida: p.medida, piezas, ...extra });
      return;
    }
    this.lineas.push({
      tipo: 'perfil',
      medida: p.medida,
      concepto: nombrePerfil(p),
      cantidad: round2(cm),
      unidad: 'cm',
      importe: (precioTira / p.medida) * cm,
      estado: precioTira === PRECIO_PENDIENTE ? 'pendiente' : 'ok',
      nota,
      piezas,
      ...extra,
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
    return { total: round2(total), lineas: this.lineas, errores: [], ...(this.avisos.length ? { avisos: this.avisos } : {}) };
  }
}
