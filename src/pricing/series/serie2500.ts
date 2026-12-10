/**
 * SERIE 2500
 * Las piezas que empiezan con "2500 ..." se agregaron con precio 1 (pendiente)
 * en precios_aluminio.json. Actualiza precios y, si tu proveedor usa otro nombre,
 * cambia el nombre aquí y en el JSON.
 *
 * Los descuentos son estándar aproximados: ajústalos con tu despiece real.
 */
import { batiente, corrediza, describirCorrediza, fijo, type ConfigCorrediza } from '../formulas';
import { inputColor, inputMosquitero, inputsHojasCorrediza, inputsVidrio } from '../inputs';
import type { InputField, Serie } from '../types';

const CORREDIZA_2500: ConfigCorrediza = {
  perfiles: {
    marco: '2500 MARCO CORREDIZO',
    hoja: '2500 HOJA CORREDIZA',
    traslape: '2500 TRASLAPE',
    adaptadorOxxo: '2500 ADAPTADOR OXXO',
    adaptadorRiel: '2500 ADAPTADOR RIEL',
    mosquitero: '2500 MOSQUITERO',
  },
  descuentos: { hojaVertical: 5, traslape: 5, vidrio: 5 },
  herrajes: { carretilla: 'Carretilla', cierre: 'Jaladera de Embutir', pijas: 6 },
  rielesBase: 2,
};

const PUERTA_CORREDIZA_2500: ConfigCorrediza = {
  perfiles: {
    marco: '2500 MARCO PUERTA CORREDIZA',
    hoja: '2500 HOJA PUERTA CORREDIZA',
    traslape: '2500 TRASLAPE',
    adaptadorOxxo: '2500 ADAPTADOR OXXO',
    adaptadorRiel: '2500 ADAPTADOR RIEL',
    mosquitero: '2500 MOSQUITERO PUERTA',
  },
  descuentos: { hojaVertical: 5, traslape: 5, vidrio: 12 },
  herrajes: { carretilla: 'Carretilla Puerta', cierre: 'Cerradura Puerta', pijas: 8 },
  rielesBase: 2,
};

const inputHojas = (max: number): InputField => ({ id: 'hojas', label: 'Número de hojas', type: 'stepper', defaultValue: 1, min: 1, max });

const AVISO_BATIENTE = 'Usa los perfiles "batiente" que ya existían en la lista (MARCO BATIENTE BOLEADO, JUNQUILLO PARA BATIENTE). Verifica que sean de la Serie 2500.';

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
        perfiles: { marco: '2500 FIJO', junquillo: '2500 JUNQUILLO' },
        descuentos: { vidrio: 5 },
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
      aviso: AVISO_BATIENTE,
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
          marco: 'MARCO BATIENTE BOLEADO',
          hoja: (d) => (d.apertura === 'interior' ? 'HOJA APERTURA INTERIOR' : 'HOJA APERTURA EXTERIOR'),
          junquillo: 'JUNQUILLO PARA BATIENTE',
        },
        descuentos: { hoja: 6.2, vidrio: 15 },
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
      aviso: AVISO_BATIENTE,
      inputs: [inputColor(), inputHojas(3), ...inputsVidrio()],
      calcular: batiente({
        perfiles: { marco: 'MARCO BATIENTE BOLEADO', hoja: '2500 HOJA PROYECTANTE', junquillo: 'JUNQUILLO PARA BATIENTE' },
        descuentos: { hoja: 6.2, vidrio: 15 },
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
        perfiles: { marco: '2500 MARCO PUERTA', hoja: '2500 HOJA PUERTA', junquillo: 'JUNQUILLO PARA BATIENTE', zoclo: '2500 ZOCLO PUERTA' },
        descuentos: { hoja: 6, vidrio: 18 },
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
