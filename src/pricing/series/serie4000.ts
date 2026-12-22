/**
 * SERIE 4000
 * Perfiles = clave del proveedor en precios_aluminio.json (hoja EUROALUM del Excel).
 * Los descuentos de corte se ajustan en ../descuentos.ts.
 */
import { corrediza, describirCorrediza, fijo, type ConfigCorrediza } from '../formulas';
import * as D from '../descuentos';
import { inputColor, inputMosquitero, inputOrdenHojas, inputsHojasCorrediza, inputsVidrio } from '../inputs';
import type { Serie } from '../types';

const CORREDIZA_4000: ConfigCorrediza = {
  perfiles: {
    marco: 2314, // MARCO PERIMETRAL DOBLE (Indalum: riel doble)
    marcoMosquitero: 2346, // MARCO PERIMETRAL TRIPLE 101.6mm (Indalum: riel triple)
    hoja: 2297, // HOJA PERIMETRAL REDONDA (Indalum: hoja de ventana; la 2316 es de puerta)
    traslape: 2276, // ADAPTADOR TRASLAPE REDONDO
    adaptadorOxxo: 2292, // CERCO OXXO REDONDO
    adaptadorRiel: 2361, // ADAPTADOR RIEL TRIPLE
    mosquitero: 2199, // MOSQUITERO CORREDIZO VENTANA
  },
  descuentos: D.CORREDIZA_4000,
  herrajes: { carretilla: 'Carretilla', cierre: 'Jaladera de Embutir', pijas: 6 },
};

export const SERIE_4000: Serie = {
  id: '4000',
  nombre: 'Serie 4000',
  descripcion: 'Línea pesada: corredizas (riel doble, o triple con mosquitero), OXXO y fijos.',
  tipos: [
    {
      id: '4000-corrediza',
      serieId: '4000',
      categoria: 'ventana',
      nombre: 'Corrediza',
      descripcion: 'XO, XX, XOX, OXO… eliges cuántas hojas fijas y móviles.',
      icono: 'corrediza',
      inputs: [
        inputColor(),
        ...inputsHojasCorrediza({ def: 1, min: 0, max: 3 }, { def: 1, min: 1, max: 4 }),
        inputOrdenHojas(),
        inputMosquitero(),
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
      descripcion: '2 móviles al centro con adaptador OXXO y fijas a los lados.',
      icono: 'oxxo',
      inputs: [
        inputColor(),
        ...inputsHojasCorrediza({ def: 2, min: 0, max: 2 }, { def: 2, min: 2, max: 2 }),
        inputMosquitero(),
        ...inputsVidrio(),
      ],
      calcular: corrediza(CORREDIZA_4000, true),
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
  ],
};
