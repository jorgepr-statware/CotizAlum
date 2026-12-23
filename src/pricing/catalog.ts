/**
 * Catálogo: SERIE → TIPO DE PRODUCTO.
 *
 * Para agregar una serie nueva:
 *   1. Crea src/pricing/series/serieXXXX.ts (copia serie2500.ts como base).
 *   2. Usa la clave del proveedor de cada perfil (src/assets/precios_aluminio.json, generado desde el Excel).
 *   3. Agrégala a SERIES abajo. La interfaz la muestra automáticamente.
 */
import { Desglose, type ResultadoPrecio } from './breakdown';
import { numMosquiteros } from './formulas';
import { getColores } from './prices';
import { SERIE_2500 } from './series/serie2500';
import { SERIE_3 } from './series/serie3';
import { SERIE_4000 } from './series/serie4000';
import type { DatosProducto, InputField, Serie, TipoProducto } from './types';

export const SERIES: Serie[] = [SERIE_4000, SERIE_2500, SERIE_3];

export const getSerie = (id: string) => SERIES.find((s) => s.id === id);

export const getTipo = (tipoId: string): TipoProducto | undefined => {
  for (const s of SERIES) {
    const t = s.tipos.find((x) => x.id === tipoId);
    if (t) return t;
  }
  return undefined;
};

export const resolverOpciones = (input: InputField, values: Record<string, unknown>) =>
  typeof input.options === 'function' ? input.options(values) : (input.options ?? []);

/** Calcula el precio unitario y su desglose. */
export const calcularPrecio = (tipo: TipoProducto, datos: DatosProducto): ResultadoPrecio => {
  const out = new Desglose(String(datos.color ?? '').toLowerCase());
  tipo.calcular(datos, out);
  return out.resultado();
};

/** Valores iniciales de un formulario: último valor recordado > defaultValue. */
export const valoresIniciales = (tipo: TipoProducto, recordados: Record<string, unknown>) => {
  const v: Record<string, unknown> = {};
  for (const input of tipo.inputs) {
    if (input.recordar && recordados[input.id] !== undefined) v[input.id] = recordados[input.id];
    else if (input.defaultValue !== undefined) v[input.id] = input.defaultValue;
  }
  // Si el grosor recordado no existe para el vidrio actual, lo quitamos
  const grosor = tipo.inputs.find((i) => i.id === 'grosor');
  if (grosor && v.grosor !== undefined && !resolverOpciones(grosor, v).some((o) => o.value === v.grosor)) delete v.grosor;
  return v;
};

/** "Corrediza" + "XO" = "Corrediza XO"; "Corrediza OXXO" + "OXXXXO" = "Corrediza OXXXXO"; "Abatible" + "Apertura exterior" = "Abatible apertura exterior". */
const titulo = (nombre: string, config?: string) => {
  if (!config) return nombre;
  if (/^[OX]+$/.test(config)) return `${nombre.replace(/\s+[OX]{2,}$/, '')} ${config}`;
  if (nombre.toUpperCase().includes(config.toUpperCase())) return nombre;
  return `${nombre} ${/[a-z]/.test(config) ? config.charAt(0).toLowerCase() + config.slice(1) : config}`;
};

/** Partes del nombre, por separado, para la cotización impresa. */
export const partesProducto = (tipo: TipoProducto, datos: DatosProducto) => {
  const config = tipo.describir?.(datos);
  const mosquiteros = numMosquiteros(datos);
  return {
    // "Corrediza XO", "Abatible apertura exterior": las siglas se quedan en mayúsculas
    // Las corredizas dicen si son ventana o puerta: "Ventana corrediza XO", "Puerta OXXO"
    titulo: titulo(
      tipo.categoria === 'ventana' && (tipo.icono === 'corrediza' || tipo.icono === 'oxxo') ? `Ventana ${tipo.nombre.charAt(0).toLowerCase()}${tipo.nombre.slice(1)}` : tipo.nombre,
      config,
    ),
    duo: datos.duo === true ? 'hoja duo, doble vidrio' : '',
    serie: getSerie(tipo.serieId)?.nombre ?? '',
    color: datos.color ? (getColores().find((c) => c.value === datos.color)?.label ?? String(datos.color)) : '',
    cristal: datos.vidrio ? `${String(datos.vidrio)} ${String(datos.grosor ?? '')} mm`.trim() : '',
    mosquitero: mosquiteros > 1 ? `con ${mosquiteros} mosquiteros` : mosquiteros === 1 ? 'con mosquitero' : '',
  };
};

/** Nombre descriptivo para la cotización. */
export const nombreProducto = (tipo: TipoProducto, datos: DatosProducto) => {
  const serie = getSerie(tipo.serieId);
  const base = tipo.categoria === 'puerta' || tipo.nombre.toLowerCase().startsWith('puerta') ? tipo.nombre : tipo.nombre === 'Fijo' ? 'Ventana fija' : `Ventana ${tipo.nombre.charAt(0).toLowerCase()}${tipo.nombre.slice(1)}`;
  const config = tipo.describir?.(datos);
  const partes = [titulo(base, config), serie?.nombre];
  if (datos.color) partes.push(`aluminio ${(getColores().find((c) => c.value === datos.color)?.label ?? String(datos.color)).toLowerCase()}`);
  if (datos.vidrio) partes.push(`cristal ${String(datos.vidrio)} ${String(datos.grosor ?? '')} mm`);
  const mosquiteros = numMosquiteros(datos);
  if (mosquiteros > 0) partes.push(mosquiteros > 1 ? `con ${mosquiteros} mosquiteros` : 'con mosquitero');
  if (datos.duo === true) partes.push('hoja duo, doble vidrio');
  return partes.filter(Boolean).join(', ');
};
