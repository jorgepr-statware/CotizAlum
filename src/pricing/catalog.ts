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
import { SERIE_1750 } from './series/serie1750';
import { SERIE_2500 } from './series/serie2500';
import { SERIE_3 } from './series/serie3';
import { SERIE_3800 } from './series/serie3800';
import { SERIE_4000 } from './series/serie4000';
import { SERIE_S35 } from './series/serieS35';
import { titulo } from './nombres';
import type { DatosProducto, Serie, TipoProducto } from './types';

export const SERIES: Serie[] = [SERIE_4000, SERIE_3800, SERIE_2500, SERIE_3, SERIE_1750, SERIE_S35];

export const getSerie = (id: string) => SERIES.find((s) => s.id === id);

export const getTipo = (tipoId: string): TipoProducto | undefined => {
  for (const s of SERIES) {
    const t = s.tipos.find((x) => x.id === tipoId);
    if (t) return t;
  }
  return undefined;
};

export { resolverOpciones, valoresIniciales } from './valores';
export { titulo } from './nombres';

/** Calcula el precio unitario y su desglose. */
export const calcularPrecio = (tipo: TipoProducto, datos: DatosProducto): ResultadoPrecio => {
  const out = new Desglose(String(datos.color ?? '').toLowerCase());
  tipo.calcular(datos, out);
  return out.resultado();
};

/** Partes del nombre, por separado, para la cotización impresa. */
export const partesProducto = (tipo: TipoProducto, datos: DatosProducto) => {
  const config = tipo.describir?.(datos);
  const r = tipo.resumen?.(datos) ?? {};
  const mosquiteros = r.mosquiteros ?? numMosquiteros(datos);
  const cristal = r.cristal ?? (datos.vidrio ? `${String(datos.vidrio)} ${String(datos.grosor ?? '')} mm`.trim() : '');
  const duo = r.duo ?? datos.duo === true;
  return {
    // "Corrediza XO", "Abatible apertura exterior": las siglas se quedan en mayúsculas
    // Las corredizas dicen si son ventana o puerta: "Ventana corrediza XO", "Puerta OXXO"
    titulo:
      r.titulo ??
      titulo(
        tipo.categoria === 'ventana' && (tipo.icono === 'corrediza' || tipo.icono === 'oxxo') ? `Ventana ${tipo.nombre.charAt(0).toLowerCase()}${tipo.nombre.slice(1)}` : tipo.nombre,
        config,
      ),
    duo: duo ? 'hoja duo, doble vidrio' : '',
    serie: getSerie(tipo.serieId)?.nombre ?? '',
    color: datos.color ? (getColores().find((c) => c.value === datos.color)?.label ?? String(datos.color)) : '',
    cristal,
    mosquitero: mosquiteros > 1 ? `con ${mosquiteros} mosquiteros` : mosquiteros === 1 ? 'con mosquitero' : '',
  };
};

/** Nombre descriptivo para la cotización. */
export const nombreProducto = (tipo: TipoProducto, datos: DatosProducto) => {
  if (tipo.resumen) {
    const p = partesProducto(tipo, datos);
    return [p.titulo, p.serie, p.color && `aluminio ${p.color.toLowerCase()}`, p.cristal && `cristal ${p.cristal}`, p.mosquitero, p.duo].filter(Boolean).join(', ');
  }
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
