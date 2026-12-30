/**
 * VENTANA COMPUESTA: módulos encimados de abajo hacia arriba (ej. fijo abajo y corrediza arriba).
 *
 * - Todos del ancho total. Cada módulo tiene su alto; uno toma lo que sobra del alto total.
 * - Cada módulo se calcula completo con la fórmula de su tipo (marco incluido) y su propio vidrio.
 *   El color del aluminio es el de la ventana.
 * - Entre módulos, según la serie, puede ir una moldura unión (línea 3": 10266, siempre natural):
 *   1 pieza al ancho por cada unión. La serie 4000 no lleva pieza de unión.
 */
import { Desglose, type PiezaPerfil } from './breakdown';
import { inputColor } from './inputs';
import { titulo } from './nombres';
import type { PerfilRef } from './prices';
import type { Categoria, DatosProducto, InputField, Modulo, TipoProducto } from './types';
import { valoresIniciales } from './valores';

export const modulosDe = (d: Record<string, unknown>): Modulo[] => (Array.isArray(d.modulos) ? (d.modulos as Modulo[]) : []);

/** Alto de cada módulo (cm), con el restante ya calculado. */
export const altosModulos = (d: DatosProducto): number[] => {
  const mods = modulosDe(d);
  const fijos = mods.reduce((s, m) => s + (m.restante ? 0 : Number(m.alto) || 0), 0);
  return mods.map((m) => (m.restante ? d.height - fijos : Number(m.alto) || 0));
};

/** "corrediza XO", "fijo", "puerta OXXO". */
export const nombreModulo = (tipo: TipoProducto, datos: DatosProducto) => {
  const t = titulo(tipo.nombre, tipo.describir?.(datos));
  return t.charAt(0).toLowerCase() + t.slice(1);
};

const datosModulo = (d: DatosProducto, m: Modulo, alto: number): DatosProducto => ({ ...m.datos, color: d.color, width: d.width, height: alto });

export interface ConfigCompuesta {
  id: string;
  serieId: string;
  /** Tipos de la serie que se pueden encimar. */
  tipos: () => TipoProducto[];
  /** Pieza entre módulos. Sin ella, los módulos solo se enciman. */
  moldura?: { ref: PerfilRef; color: string };
  /** Módulos de una ventana nueva: [tipoId, alto o 'resto'] de abajo hacia arriba. */
  inicial: [string, number | 'resto'][];
}

const pieza = (uso: string, largo: number, cantidad: number): PiezaPerfil => ({ uso, largo, cantidad, corte: '90' });

/** Calcula un producto dentro de otro (módulo de una compuesta, puerta o ventana de una bandera) y suma sus líneas. */
export const agregarSubproducto = (out: Desglose, tipo: TipoProducto, datos: DatosProducto, nombre: string, prefijoUso: string) => {
  const sub = new Desglose(String(datos.color ?? '').toLowerCase());
  tipo.calcular(datos, sub);
  sub.errores.forEach((e) => out.error(`${nombre}: ${e}`));
  sub.avisos.forEach((a) => out.aviso(`${nombre}: ${a}`));
  for (const l of sub.lineas) {
    out.lineas.push({
      ...l,
      nota: l.nota ? `${nombre} · ${l.nota}` : nombre,
      ...(l.piezas ? { piezas: l.piezas.map((p) => ({ ...p, uso: `${prefijoUso} ${p.uso}` })) } : {}),
    });
  }
};

/** Cristales distintos de varios productos, para el nombre. */
export const cristalesDe = (datos: Record<string, unknown>[]) =>
  [...new Set(datos.filter((x) => x.vidrio).map((x) => `${String(x.vidrio)} ${String(x.grosor ?? '')} mm`.trim()))].join(' / ');

export const tipoCompuesta = (cfg: ConfigCompuesta): TipoProducto => {
  const buscar = (id: string) => cfg.tipos().find((t) => t.id === id);

  const describir = (d: DatosProducto) =>
    modulosDe(d)
      .map((m, i) => {
        const t = buscar(m.tipoId);
        return t ? nombreModulo(t, datosModulo(d, m, altosModulos(d)[i])) : '?';
      })
      .join(' + ');

  const categoriaDe = (d: DatosProducto): Categoria => (modulosDe(d).some((m) => buscar(m.tipoId)?.categoria === 'puerta') ? 'puerta' : 'ventana');

  const inputModulos: InputField = {
    id: 'modulos',
    label: 'Módulos, de abajo hacia arriba',
    type: 'modulos',
    tiposModulo: cfg.tipos,
    modulosIniciales: (rec) =>
      cfg.inicial.flatMap(([id, alto]) => {
        const t = buscar(id);
        if (!t) return [];
        const datos = valoresIniciales(t, rec);
        delete datos.color;
        return [{ tipoId: id, alto: alto === 'resto' ? 0 : alto, ...(alto === 'resto' ? { restante: true } : {}), datos }];
      }),
  };

  const calcular = (d: DatosProducto, out: Desglose) => {
    if (!(d.width > 0)) out.error('El ancho debe ser mayor a 0.');
    if (!(d.height > 0)) out.error('El alto debe ser mayor a 0.');
    if (!d.color) out.error('Selecciona el color del aluminio.');
    const mods = modulosDe(d);
    if (mods.length < 2) out.error('Una ventana compuesta lleva al menos 2 módulos.');
    const restantes = mods.filter((m) => m.restante).length;
    if (restantes !== 1) out.error('Marca un módulo (solo uno) que tome el alto restante.');
    if (out.errores.length) return;
    const altos = altosModulos(d);
    mods.forEach((m, i) => {
      const etiqueta = `Módulo ${i + 1}`;
      const tipo = buscar(m.tipoId);
      if (!tipo) return out.error(`${etiqueta}: tipo de producto no encontrado.`);
      if (!(altos[i] > 0)) return out.error(`${etiqueta}: el alto debe ser mayor a 0 (los demás módulos suman más que el alto total).`);
      const datos = datosModulo(d, m, altos[i]);
      agregarSubproducto(out, tipo, datos, `${etiqueta} (${nombreModulo(tipo, datos)})`, `M${i + 1}`);
    });
    if (out.errores.length) return;
    if (cfg.moldura && mods.length > 1) out.perfil(cfg.moldura.ref, [pieza('Moldura unión', d.width, mods.length - 1)], 'Entre módulos', cfg.moldura.color);
  };

  const tipo: TipoProducto = {
    id: cfg.id,
    serieId: cfg.serieId,
    categoria: 'ventana',
    nombre: 'Ventana compuesta',
    descripcion: `Módulos encimados (ej. fijo abajo y corrediza arriba), del mismo ancho${cfg.moldura ? ', con moldura unión entre ellos' : ''}.`,
    icono: 'compuesta',
    inputs: [inputColor(), inputModulos],
    calcular,
    describir,
    categoriaDe,
    resumen: (d) => infoCompuesta(tipo, d),
  };
  return tipo;
};

/** Datos de una compuesta para su nombre: título, cristales, mosquiteros, duo. */
export const infoCompuesta = (tipo: TipoProducto, d: DatosProducto) => {
  const mods = modulosDe(d);
  const mosquiteros = mods.reduce((s, m) => s + (Number(m.datos.mosquiteros) || 0), 0);
  const esPuerta = tipo.categoriaDe?.(d) === 'puerta';
  return {
    titulo: `${esPuerta ? 'Puerta' : 'Ventana'} compuesta: ${tipo.describir?.(d) ?? ''}`,
    cristal: cristalesDe(mods.map((m) => m.datos)),
    mosquiteros,
    duo: mods.some((m) => m.datos.duo === true),
  };
};
