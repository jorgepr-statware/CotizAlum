/**
 * Acceso a las listas de precios (JSON en src/assets).
 *
 * - precios_aluminio.json  -> precio de la TIRA completa (campo "medida", normalmente 610 cm) por color.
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
  id: number;
  nombre: string;
  serie: string;
  medida: number;
  nota?: string;
  [color: string]: string | number | undefined;
}

export interface VidrioPrecio {
  nombre: string;
  [grosor: string]: string | number;
}

export interface AditamentoPrecio {
  id: string;
  nombre: string;
  precio: number;
}

export const PERFILES = aluminioData as unknown as PerfilPrecio[];
export const VIDRIOS = vidrioData as unknown as VidrioPrecio[];
export const ADITAMENTOS = aditamentosData as unknown as AditamentoPrecio[];

const NO_COLOR_KEYS = new Set(['id', 'nombre', 'serie', 'medida', 'nota']);
const norm = (s: string) => s.trim().toLowerCase();

/** Colores disponibles: se leen de las columnas del JSON de aluminio. */
export const getColores = (): { label: string; value: string }[] => {
  const keys = new Set<string>();
  PERFILES.forEach((p) => Object.keys(p).forEach((k) => !NO_COLOR_KEYS.has(k) && keys.add(k)));
  return [...keys].map((k) => ({ label: k.charAt(0).toUpperCase() + k.slice(1), value: k }));
};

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

export const findPerfil = (nombre: string) => PERFILES.find((p) => norm(p.nombre) === norm(nombre));
export const findVidrio = (nombre: string) => VIDRIOS.find((v) => norm(v.nombre) === norm(nombre));
export const findAditamento = (nombre: string) => ADITAMENTOS.find((a) => norm(a.nombre) === norm(nombre));
