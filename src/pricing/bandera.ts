/**
 * PUERTA BANDERA: una puerta y, a un lado, un fijo o una ventana corrediza de cualquier serie que los tenga.
 * Mismo alto y mismo color. Cada uno con su marco completo, sin pieza de unión.
 * El ancho del fijo o la corrediza se captura; la puerta toma el resto del ancho total.
 */
import type { Desglose } from './breakdown';
import { agregarSubproducto, cristalesDe, nombreModulo } from './compuesta';
import type { DatosProducto, InputField, Lateral, TipoProducto } from './types';
import { valoresIniciales } from './valores';

export interface OpcionLateral {
  tipo: TipoProducto;
  /** "Serie 4000", "Línea 3"". */
  serie: string;
}

export const lateralDe = (d: Record<string, unknown>): Lateral | undefined =>
  d.lateral && typeof d.lateral === 'object' ? (d.lateral as Lateral) : undefined;

/** Ancho de la puerta y del fijo/corrediza (cm). */
export const anchosBandera = (d: DatosProducto) => {
  const l = Number(lateralDe(d)?.ancho) || 0;
  return { puerta: d.width - l, lateral: l };
};

export interface ConfigBandera {
  id: string;
  serieId: string;
  puerta: TipoProducto;
  /** Fijos y corredizas que pueden ir al lado. */
  laterales: () => OpcionLateral[];
  /** Con qué empieza: tipo y ancho. */
  inicial: [string, number];
}

export const tipoBandera = (cfg: ConfigBandera): TipoProducto => {
  const buscar = (id: string) => cfg.laterales().find((o) => o.tipo.id === id);
  const datosPuerta = (d: DatosProducto): DatosProducto => ({ ...d, width: anchosBandera(d).puerta });
  const datosLateral = (d: DatosProducto, l: Lateral): DatosProducto => ({ ...l.datos, color: d.color, width: anchosBandera(d).lateral, height: d.height });

  const inputLateral: InputField = {
    id: 'lateral',
    label: 'Fijo o ventana al lado',
    type: 'lateral',
    tiposModulo: () => cfg.laterales().map((o) => o.tipo),
    lateralInicial: (rec) => {
      const o = buscar(cfg.inicial[0]) ?? cfg.laterales()[0];
      const datos = valoresIniciales(o.tipo, rec);
      delete datos.color;
      return { tipoId: o.tipo.id, ancho: cfg.inicial[1], datos };
    },
  };

  const describir = (d: DatosProducto) => {
    const l = lateralDe(d);
    const o = l && buscar(l.tipoId);
    const puerta = nombreModulo(cfg.puerta, datosPuerta(d));
    return o ? `${puerta} + ${nombreModulo(o.tipo, datosLateral(d, l))} ${o.serie}` : puerta;
  };

  const calcular = (d: DatosProducto, out: Desglose) => {
    if (!(d.width > 0)) out.error('El ancho debe ser mayor a 0.');
    if (!(d.height > 0)) out.error('El alto debe ser mayor a 0.');
    if (!d.color) out.error('Selecciona el color del aluminio.');
    const l = lateralDe(d);
    const o = l && buscar(l.tipoId);
    if (!l || !o) out.error('Elige el fijo o la ventana que va al lado.');
    if (out.errores.length || !l || !o) return;
    const { puerta, lateral } = anchosBandera(d);
    if (!(lateral > 0)) return out.error('El ancho del fijo o la ventana debe ser mayor a 0.');
    if (!(puerta > 0)) return out.error('El fijo o la ventana es más ancho que el total: no queda espacio para la puerta.');
    agregarSubproducto(out, cfg.puerta, datosPuerta(d), 'Puerta', 'P');
    const dl = datosLateral(d, l);
    agregarSubproducto(out, o.tipo, dl, `Al lado (${nombreModulo(o.tipo, dl)} ${o.serie})`, 'L');
  };

  return {
    id: cfg.id,
    serieId: cfg.serieId,
    categoria: 'puerta',
    nombre: 'Puerta bandera',
    descripcion: 'Una puerta con un fijo o una ventana corrediza al lado (de cualquier serie), del mismo alto.',
    icono: 'bandera',
    aviso: cfg.puerta.aviso,
    inputs: [
      ...cfg.puerta.inputs,
      {
        id: 'ladoLateral',
        label: 'El fijo o la ventana va a la',
        type: 'select',
        primeraPorDefecto: true,
        options: [
          { label: 'Derecha de la puerta', value: 'derecha' },
          { label: 'Izquierda de la puerta', value: 'izquierda' },
        ],
      },
      inputLateral,
    ],
    calcular,
    describir,
    resumen: (d) => {
      const l = lateralDe(d);
      const puerta = cfg.puerta.resumen?.(datosPuerta(d)) ?? {};
      return {
        titulo: `Puerta bandera: ${describir(d)}`,
        cristal: cristalesDe([...(puerta.cristal === '' ? [] : [d]), ...(l ? [l.datos] : [])]),
        mosquiteros: Number(l?.datos.mosquiteros) || 0,
        duo: l?.datos.duo === true,
      };
    },
  };
};

/** Fijos y ventanas corredizas de estas series (sin OXXO, puertas ni compuestas). */
export const lateralesDe = (series: () => { nombre: string; tipos: TipoProducto[] }[]) => (): OpcionLateral[] =>
  series().flatMap((s) => s.tipos.filter((t) => t.categoria === 'ventana' && (t.icono === 'fijo' || t.icono === 'corrediza')).map((tipo) => ({ tipo, serie: s.nombre })));
