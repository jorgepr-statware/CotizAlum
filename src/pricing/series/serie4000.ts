/**
 * SERIE 4000
 * Perfiles = clave del proveedor en precios_aluminio.json (hoja EUROALUM del Excel).
 * Los descuentos de corte se ajustan en ../descuentos.ts.
 */
import { corrediza, describirCorrediza, fijo, type ConfigCorrediza } from '../formulas';
import * as D from '../descuentos';
import { inputColor, inputDuo, inputMosquitero, inputOrdenHojas, inputsHojasCorrediza, inputsVidrio } from '../inputs';
import { tipoCompuesta } from '../compuesta';
import type { Serie, TipoProducto } from '../types';

const CORREDIZA_4000: ConfigCorrediza = {
  perfiles: {
    marco: 2314, // MARCO PERIMETRAL DOBLE (Indalum: riel doble)
    marcoTriple: 2346, // MARCO PERIMETRAL TRIPLE 101.6mm (Indalum: riel triple)
    hoja: 2297, // HOJA PERIMETRAL REDONDA (Indalum: hoja de ventana; la 2316 es de puerta)
    hojaDuo: 2298, // HOJA PERIMETRAL DUO REDONDA (ventana)
    traslape: 2276, // ADAPTADOR TRASLAPE REDONDO
    adaptadorOxxo: 2292, // CERCO OXXO REDONDO
    adaptadorRiel: 2361, // ADAPTADOR RIEL TRIPLE
    mosquitero: 2199, // MOSQUITERO CORREDIZO VENTANA
  },
  descuentos: D.CORREDIZA_4000,
  herrajes: { carretilla: 'Carretilla', cierre: 'Jaladera de Embutir', pijas: 6 },
};

// Indalum 4000 puerta doble corrediza: riel 2314, hoja de puerta, traslape puerta 2344
const PUERTA_CORREDIZA_4000: ConfigCorrediza = {
  perfiles: {
    marco: 2314,
    marcoTriple: 2346,
    hoja: 2316, // HOJA PERIMETRAL REDONDA (Indalum: "hoja puerta")
    hojaDuo: 2319, // HOJA PERIMETRAL DUO REDONDA (Indalum: "hoja puerta duo")
    traslape: 2344, // ADAPTADOR TRASLAPE LARGO (Indalum: "adaptador traslape puerta")
    adaptadorOxxo: 2292,
    adaptadorRiel: 2361,
    mosquitero: 2198, // MOSQUITERO CORREDIZO PUERTA
  },
  descuentos: D.PUERTA_CORREDIZA_4000,
  herrajes: { carretilla: 'Carretilla', cierre: 'Jaladera de Embutir', pijas: 8 },
  partirRiel: false, // solo corredizas de ventana y OXXO
};

export const SERIE_4000: Serie = {
  id: '4000',
  nombre: 'Serie 4000',
  descripcion: 'Línea pesada: ventanas y puertas corredizas y OXXO (perfil de ventana o de puerta, sencillo o duo) y fijos.',
  tipos: [] as TipoProducto[],
};

const TIPOS_4000: TipoProducto[] = [
  {
    id: '4000-corrediza',
    serieId: '4000',
    categoria: 'ventana',
    nombre: 'Corrediza',
    descripcion: 'Ventana con perfil de ventana (hoja 2297, duo 2298). XO, XX, XOX, OXO…',
    icono: 'corrediza',
    inputs: [
      inputColor(),
      ...inputsHojasCorrediza({ def: 1, min: 0, max: 3 }, { def: 1, min: 1, max: 4 }),
      inputOrdenHojas(),
      inputMosquitero(),
      inputDuo(),
      ...inputsVidrio(),
    ],
    calcular: corrediza(CORREDIZA_4000, false),
    describir: describirCorrediza(false),
  },
  {
    id: '4000-oxxo',
    serieId: '4000',
    categoria: 'ventana',
    nombre: 'Corrediza OXXO',
    descripcion: 'Móviles al centro (2, 4 o 6) con adaptador OXXO y fijas a los lados: OXXO, OXXXXO, OXXXXXXO.',
    icono: 'oxxo',
    inputs: [
      inputColor(),
      ...inputsHojasCorrediza({ def: 2, min: 0, max: 2 }, { def: 2, min: 2, max: 6 }),
      inputMosquitero(),
      inputDuo(),
      ...inputsVidrio(),
    ],
    calcular: corrediza(CORREDIZA_4000, true),
    describir: describirCorrediza(true),
  },
  {
    id: '4000-puerta-corrediza',
    serieId: '4000',
    categoria: 'puerta',
    nombre: 'Puerta corrediza',
    descripcion: 'Con perfil de puerta (hoja 2316, duo 2319) y traslape de puerta 2344. XO, XX, XOX…',
    icono: 'puerta-corrediza',
    inputs: [
      inputColor(),
      ...inputsHojasCorrediza({ def: 1, min: 0, max: 3 }, { def: 1, min: 1, max: 4 }),
      inputOrdenHojas(),
      inputMosquitero(),
      inputDuo(),
      ...inputsVidrio(),
    ],
    calcular: corrediza(PUERTA_CORREDIZA_4000, false),
    describir: describirCorrediza(false),
  },
  {
    id: '4000-puerta-oxxo',
    serieId: '4000',
    categoria: 'puerta',
    nombre: 'Puerta OXXO',
    descripcion: 'Con perfil de puerta. Móviles al centro (2, 4 o 6) con adaptador OXXO y fijas a los lados.',
    icono: 'oxxo',
    inputs: [
      inputColor(),
      ...inputsHojasCorrediza({ def: 2, min: 0, max: 2 }, { def: 2, min: 2, max: 6 }),
      inputMosquitero(),
      inputDuo(),
      ...inputsVidrio(),
    ],
    calcular: corrediza(PUERTA_CORREDIZA_4000, true),
    describir: describirCorrediza(true),
  },
  {
    id: '4000-fijo',
    serieId: '4000',
    categoria: 'ventana',
    nombre: 'Fijo',
    descripcion: 'Ventana fija sin apertura.',
    icono: 'fijo',
    describir: (d) => (d.fondo === 'triple' ? 'Fondo triple' : ''),
    inputs: [
      inputColor(),
      {
        id: 'fondo',
        label: 'Fondo del marco',
        type: 'select',
        defaultValue: 'doble',
        options: [
          { label: 'Como riel doble: fijo 12009 (69.6 mm)', value: 'doble' },
          { label: 'Como riel triple: fijo 12013 (101.6 mm)', value: 'triple' },
        ],
      },
      ...inputsVidrio(),
    ],
    // Indalum: el fijo 12009 va con el riel doble y junquillo 12012; el 12013 con el riel triple y junquillo 12010
    calcular: fijo({
      perfiles: (d) => (d.fondo === 'triple' ? { marco: 12013, junquillo: 12010 } : { marco: 12009, junquillo: 12012 }),
      descuentos: D.FIJO_4000,
      pijas: 6,
    }),
  },
];

// Módulos completos encimados, sin pieza de unión
SERIE_4000.tipos = [
  ...TIPOS_4000,
  tipoCompuesta({
    id: '4000-compuesta',
    serieId: '4000',
    tipos: () => TIPOS_4000,
    inicial: [
      ['4000-fijo', 100],
      ['4000-corrediza', 'resto'],
    ],
  }),
];

