/**
 * Acceso a las listas de precios (JSON en src/assets).
 *
 * - precios_aluminio.json  -> lista del proveedor: precio de la TIRA completa ("medida", en cm) por color.
 *                             Se genera con `npm run precios -- lista.xlsx`; no se edita a mano.
 * - precios_vidrio.json    -> precio por m² según tipo y grosor (mm).
 * - precios_aditamentos.json -> precio por pieza (o por metro / m² según el aditamento).
 *
 * Un precio igual a 1 se considera "pendiente" (valor por defecto) y la app lo marca
 * para que se actualice.
 */
import aluminioData from '../assets/precios_aluminio.json';
import vidrioData from '../assets/precios_vidrio.json';
import aditamentosData from '../assets/precios_aditamentos.json';

export const PRECIO_PENDIENTE = 1;

export interface PerfilPrecio {
  /** Clave del proveedor. Es lo que usan las series para encontrar el perfil. */
  clave: number;
  nombre: string;
  /** Largo de la tira en cm. */
  medida: number;
  /** Hoja y sección del Excel donde aparece. */
  secciones: string[];
  /** Precio de la tira por color (id de color). */
  precios: Record<string, number>;
}

/**
 * Cómo una serie indica un perfil: la clave del proveedor (número) o, si aún no tiene,
 * un texto que lo describe. Un texto siempre sale como "sin precio" en el desglose.
 */
export type PerfilRef = number | string;

export interface VidrioPrecio {
  nombre: string;
  [grosor: string]: string | number;
}

export interface AditamentoPrecio {
  id: string;
  nombre: string;
  precio: number;
}

const ALUMINIO = aluminioData as unknown as { proveedor: string; archivo: string; importado: string; colores: { id: string; nombre: string }[]; perfiles: PerfilPrecio[] };
export const PERFILES = ALUMINIO.perfiles;
export const LISTA_ALUMINIO = { proveedor: ALUMINIO.proveedor, archivo: ALUMINIO.archivo, importado: ALUMINIO.importado };
export const VIDRIOS = vidrioData as unknown as VidrioPrecio[];
export const ADITAMENTOS = aditamentosData as unknown as AditamentoPrecio[];

const norm = (s: string) => s.trim().toLowerCase();

/** Colores disponibles, en el orden del JSON de aluminio. */
export const getColores = (): { label: string; value: string }[] => ALUMINIO.colores.map((c) => ({ label: c.nombre, value: c.id }));

export const getTiposVidrio = (): { label: string; value: string }[] =>
  VIDRIOS.map((v) => ({ label: v.nombre, value: v.nombre }));

export const getGrosoresVidrio = (tipo: string): { label: string; value: string }[] => {
  const v = VIDRIOS.find((x) => norm(x.nombre) === norm(tipo ?? ''));
  if (!v) return [];
  return Object.keys(v)
    .filter((k) => k !== 'nombre')
    .sort((a, b) => Number(a) - Number(b))
    .map((k) => ({ label: `${k} mm`, value: k }));
};

const POR_CLAVE = new Map(PERFILES.map((p) => [p.clave, p]));
export const findPerfil = (ref: PerfilRef) => (typeof ref === 'number' ? POR_CLAVE.get(ref) : undefined);
/** Nombre con el que sale un perfil en desglose y cortes: "1699 HOJA PERIMERAL". */
export const nombrePerfil = (p: PerfilPrecio) => `${p.clave} ${p.nombre}`;
export const findVidrio = (nombre: string) => VIDRIOS.find((v) => norm(v.nombre) === norm(nombre));
export const findAditamento = (nombre: string) => ADITAMENTOS.find((a) => norm(a.nombre) === norm(nombre));
