/**
 * SERIE 2500
 * Perfiles = clave del proveedor en precios_aluminio.json (hoja EUROALUM del Excel).
 * Un texto en lugar de clave = la lista no trae ese perfil: sale "sin precio" en el desglose.
 *
 * Los descuentos son aproximados: ajústalos en ../descuentos.ts con tu despiece real.
 */
import { batiente, corrediza, describirCorrediza, fijo, type ConfigCorrediza } from '../formulas';
import * as D from '../descuentos';
import { inputColor, inputMosquitero, inputsHojasCorrediza, inputsVidrio } from '../inputs';
import type { InputField, Serie } from '../types';

const CORREDIZA_2500: ConfigCorrediza = {
  perfiles: {
    marco: 1695, // Excel: "RIEL TRIPLE"; Indalum: 1695 = riel doble
    hoja: 1699, // HOJA PERIMERAL
    traslape: 1619, // ADAPTADOR TRASLAPE
    adaptadorOxxo: 'Adaptador OXXO 2500 (no viene en la lista)',
    adaptadorRiel: 'Adaptador riel 2500 (no viene en la lista)',
    mosquitero: 1612, // MOSQUITERO PERIMETRAL
  },
  descuentos: D.CORREDIZA_2500,
  herrajes: { carretilla: 'Carretilla', cierre: 'Jaladera de Embutir', pijas: 6 },
  rielesBase: 2,
};

const PUERTA_CORREDIZA_2500: ConfigCorrediza = {
  perfiles: {
    marco: 1695,
    hoja: 1699, // Indalum usa la misma hoja en ventana y puerta corrediza
    traslape: 1619,
    adaptadorOxxo: 'Adaptador OXXO 2500 (no viene en la lista)',
    adaptadorRiel: 'Adaptador riel 2500 (no viene en la lista)',
    mosquitero: 1612,
  },
  descuentos: D.PUERTA_CORREDIZA_2500,
  herrajes: { carretilla: 'Carretilla Puerta', cierre: 'Cerradura Puerta', pijas: 8 },
  rielesBase: 2,
};

const inputHojas = (max: number): InputField => ({ id: 'hojas', label: 'Número de hojas', type: 'stepper', defaultValue: 1, min: 1, max });

export const SERIE_2500: Serie = {
  id: '2500',
  nombre: 'Serie 2500',
  descripcion: 'Línea ligera: corredizas, fijos, abatibles, proyección y puertas.',
  tipos: [
    {
      id: '2500-corrediza',
      serieId: '2500',
      categoria: 'ventana',
      nombre: 'Corrediza',
      descripcion: 'XO, XX, XOX, OXO… eliges cuántas hojas fijas y móviles.',
      icono: 'corrediza',
      inputs: [
        inputColor(),
        ...inputsHojasCorrediza({ def: 1, min: 0, max: 3 }, { def: 1, min: 1, max: 4 }),
        inputMosquitero(),
        ...inputsVidrio(),
      ],
      calcular: corrediza(CORREDIZA_2500, false),
      describir: describirCorrediza(false),
    },
    {
      id: '2500-oxxo',
      serieId: '2500',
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
      calcular: corrediza(CORREDIZA_2500, true),
      describir: describirCorrediza(true),
    },
    {
      id: '2500-fijo',
      serieId: '2500',
      categoria: 'ventana',
      nombre: 'Fijo',
      descripcion: 'Ventana fija sin apertura.',
      icono: 'fijo',
      inputs: [inputColor(), ...inputsVidrio()],
      calcular: fijo({
        perfiles: { marco: 1618, junquillo: 1668 }, // MARCO FIJO Y BATIENTE, JUNQUILLO REDONDO
        descuentos: D.FIJO_2500,
        pijas: 6,
      }),
    },
    {
      id: '2500-abatible',
      serieId: '2500',
      categoria: 'ventana',
      nombre: 'Abatible',
      descripcion: 'Abre como puerta, hacia adentro o hacia afuera.',
      icono: 'abatible',
      inputs: [
        inputColor(),
        inputHojas(2),
        {
          id: 'apertura',
          label: 'Dirección de apertura',
          type: 'select',
          defaultValue: 'exterior',
          options: [
            { label: 'Hacia afuera', value: 'exterior' },
            { label: 'Hacia adentro', value: 'interior' },
          ],
        },
        ...inputsVidrio(),
      ],
      calcular: batiente({
        perfiles: {
          marco: 1677, // MARCO BATIENTE VENTANA
          hoja: (d) => (d.apertura === 'interior' ? 1680 : 1678), // HOJA VENTANA APERT INT / EXT
          junquillo: 1668, // JUNQUILLO REDONDO
        },
        descuentos: D.ABATIBLE_2500,
        herrajesPorHoja: [
          ['Bisagra', (d) => (d.height > 150 ? 3 : 2), '2 por hoja (3 si mide más de 1.50 m)'],
          ['Brazo de Friccion', 1, '1 par por hoja'],
          ['Jaladera Abatible', 1],
        ],
        pijas: 6,
      }),
      describir: (d) => `${d.apertura === 'interior' ? 'Apertura interior' : 'Apertura exterior'}${Number(d.hojas) > 1 ? `, ${d.hojas} hojas` : ''}`,
    },
    {
      id: '2500-proyeccion',
      serieId: '2500',
      categoria: 'ventana',
      nombre: 'Proyección',
      descripcion: 'Bisagra arriba, abre hacia afuera con brazos de proyección.',
      icono: 'proyeccion',
      inputs: [inputColor(), inputHojas(3), ...inputsVidrio()],
      calcular: batiente({
        perfiles: { marco: 1677, hoja: 1678, junquillo: 1668 },
        descuentos: D.PROYECCION_2500,
        herrajesPorHoja: [
          ['Brazo de Proyeccion', 1, '1 par por hoja'],
          ['Jaladera Abatible', 1],
        ],
        pijas: 6,
      }),
    },
    {
      id: '2500-puerta-abatible',
      serieId: '2500',
      categoria: 'puerta',
      nombre: 'Puerta abatible',
      descripcion: 'Puerta de 1 o 2 hojas con bisagras y cerradura.',
      icono: 'puerta-abatible',
      inputs: [inputColor(), inputHojas(2), ...inputsVidrio()],
      calcular: batiente({
        perfiles: { marco: 1681, hoja: 1683, junquillo: 1684, zoclo: 1692 }, // MARCO BATIENTE PUERTA, HOJA PUERTA APERT, JUNQUILLO RECTO, ZOCLO
        descuentos: D.PUERTA_ABATIBLE_2500,
        marcoTresLados: true,
        herrajesPorHoja: [
          ['Bisagra', (d) => (d.height > 220 ? 4 : 3), '3 por hoja (4 si mide más de 2.20 m)'],
          ['Jaladera Puerta', 1],
        ],
        herrajesPorProducto: [['Cerradura Puerta', 1]],
        pijas: 8,
      }),
      describir: (d) => (Number(d.hojas) > 1 ? `${d.hojas} hojas` : '1 hoja'),
    },
    {
      id: '2500-puerta-corrediza',
      serieId: '2500',
      categoria: 'puerta',
      nombre: 'Puerta corrediza',
      descripcion: 'Puerta corrediza XO, XX, OXXO…',
      icono: 'puerta-corrediza',
      inputs: [
        inputColor(),
        ...inputsHojasCorrediza({ def: 1, min: 0, max: 3 }, { def: 1, min: 1, max: 4 }),
        inputMosquitero(),
        ...inputsVidrio(),
      ],
      calcular: corrediza(PUERTA_CORREDIZA_2500, false),
      describir: describirCorrediza(false),
    },
  ],
};
