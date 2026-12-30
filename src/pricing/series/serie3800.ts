/**
 * SERIE 3800 (Euroalum): corredizas de ventana y de puerta, normales y OXXO.
 * Perfiles = clave del proveedor (sección "CORREDIZO EUROALUM 3800" del Excel).
 * Descuentos del catálogo Indalum en ../descuentos.ts (CORREDIZA_3800, PUERTA_CORREDIZA_3800).
 */
import * as D from '../descuentos';
import { corrediza3800, describirCorrediza, type ConfigCorrediza3800 } from '../formulas';
import { inputColor, inputDuo, inputMosquitero, inputOrdenHojas, inputsHojasCorrediza, inputsVidrio } from '../inputs';
import type { Serie } from '../types';

const MARCO_3800 = {
  riel: 22263, // RIEL DOBLE (Indalum 12263)
  rielTriple: 22264, // RIEL TRIPLE (Indalum 12264)
  jamba: 22208, // JAMBA DOBLE (Indalum 12208)
  jambaTriple: 12209, // JAMBA TRIPLE
  adaptadorOxxo: 12292, // ADAPTADOR OXXO
  cabezalMosquitero: 12271, // RIEL COLGANTE (Indalum: cabezal mosquitero)
  guiaMosquitero: 12272, // GUIA PARA MOSQUITERO
  hojaMosquitero: 2138, // HOJA MOSQUITERO
};

const VENTANA_3800: ConfigCorrediza3800 = {
  perfiles: {
    ...MARCO_3800,
    horizontal: 12240, // CABEZAL (Indalum: zoclo y cabezal ventana)
    horizontalDuo: 12241, // CABEZAL DUO
    cerco: 12288, // CERCO VENTANA
    cercoDuo: 12289, // CERCO VENTANA DUO
    traslape: 12297, // TRASLAPE VENTANA
    traslapeDuo: 12298, // TRASLAPE VENTANA DUO
  },
  descuentos: D.CORREDIZA_3800,
  herrajes: { carretilla: 'Carretilla', cierre: 'Jaladera de Embutir', pijas: 6 },
};

const PUERTA_3800: ConfigCorrediza3800 = {
  perfiles: {
    ...MARCO_3800,
    horizontal: 12245, // ZOCLO Y CABEZAL PUERTA
    horizontalDuo: 12246, // ZOCLO Y CABEZAL PUERTA DUO
    cerco: 12290, // CERCO PUERTA
    cercoDuo: 12291, // CERCO PUERTA DUO
    traslape: 12299, // TRASLAPE PUERTA
    traslapeDuo: 12300, // TRASLAPE PUERTA DUO
  },
  descuentos: D.PUERTA_CORREDIZA_3800,
  herrajes: { carretilla: 'Carretilla', cierre: 'Jaladera de Embutir', pijas: 8 },
  partirRiel: false,
};

const opciones = (oxxo: boolean) => [
  inputColor(),
  ...(oxxo
    ? inputsHojasCorrediza({ def: 2, min: 0, max: 2 }, { def: 2, min: 2, max: 4 })
    : [...inputsHojasCorrediza({ def: 1, min: 0, max: 3 }, { def: 1, min: 1, max: 3 }), inputOrdenHojas()]),
  { ...inputMosquitero(), ayuda: 'El mosquitero va en su propia guía: no cambia el riel.' },
  inputDuo(),
  ...inputsVidrio(),
];

export const SERIE_3800: Serie = {
  id: '3800',
  nombre: 'Serie 3800',
  descripcion: 'Euroalum: ventanas y puertas corredizas y OXXO (sencillas o duo). Riel doble o triple, cortes a 90°.',
  tipos: [
    {
      id: '3800-corrediza',
      serieId: '3800',
      categoria: 'ventana',
      nombre: 'Corrediza',
      descripcion: 'Ventana con cerco y traslape de ventana. XO, XOX, OXO…; hasta riel triple.',
      icono: 'corrediza',
      inputs: opciones(false),
      calcular: corrediza3800(VENTANA_3800, false),
      describir: describirCorrediza(false),
    },
    {
      id: '3800-oxxo',
      serieId: '3800',
      categoria: 'ventana',
      nombre: 'Corrediza OXXO',
      descripcion: 'Móviles al centro con adaptador OXXO y fijas a los lados.',
      icono: 'oxxo',
      inputs: opciones(true),
      calcular: corrediza3800(VENTANA_3800, true),
      describir: describirCorrediza(true),
    },
    {
      id: '3800-puerta-corrediza',
      serieId: '3800',
      categoria: 'puerta',
      nombre: 'Puerta corrediza',
      descripcion: 'Con zoclo y cabezal, cerco y traslape de puerta.',
      icono: 'puerta-corrediza',
      inputs: opciones(false),
      calcular: corrediza3800(PUERTA_3800, false),
      describir: describirCorrediza(false),
    },
    {
      id: '3800-puerta-oxxo',
      serieId: '3800',
      categoria: 'puerta',
      nombre: 'Puerta OXXO',
      descripcion: 'Con perfiles de puerta. Móviles al centro con adaptador OXXO.',
      icono: 'oxxo',
      inputs: opciones(true),
      calcular: corrediza3800(PUERTA_3800, true),
      describir: describirCorrediza(true),
    },
  ],
};
