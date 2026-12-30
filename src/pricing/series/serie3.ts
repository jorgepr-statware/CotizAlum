/**
 * LÍNEA DE 3" (TRADICIONAL)
 * Perfiles = clave del proveedor en precios_aluminio.json (hoja TRADICIONAL del Excel).
 * Descuentos POR CONFIRMAR en ../descuentos.ts (CORREDIZA_3, PUERTA_CORREDIZA_3, FIJO_3).
 */
import * as D from '../descuentos';
import { lateralesDe, tipoBandera } from '../bandera';
import { conVidrio, corredizaTradicional, describirCorrediza, describirPuerta, fijoTradicional, puertaTradicional, type ConfigTradicional } from '../formulas';
import { inputColor, inputMosquitero, inputOrdenHojas, inputsHojasCorrediza, inputsPuerta, inputsVidrio } from '../inputs';
import { SERIE_2500 } from './serie2500';
import { SERIE_3800 } from './serie3800';
import { SERIE_4000 } from './serie4000';
import { tipoCompuesta } from '../compuesta';
import type { Serie, TipoProducto } from '../types';

// Del taller (30 dic 2026): ventana y puerta usan los mismos perfiles, los de puerta.
const PERFILES_3 = {
  jamba: 7826, // JAMBA (lados del marco)
  jambaMosquitero: 7862, // JAMBA C/MOSQ (arriba, siempre)
  riel: 9957, // RIEL S/MOSQ (abajo, siempre)
  adaptadorMosquitero: 9966, // ADAPTADOR P/MOSQ. (sección de 2"), solo con mosquitero
  cabezal: 7836, // CABEZAL
  zoclo: 7842, // ZOCLO PUERTA
  cerco: 7847, // CERCO PUERTA
  traslape: 7848, // TRASLAPE PUERTA
  adaptadorOxxo: 7828, // ADAPTADOR OXXO
  mosquiteroHorizontal: 6533, // MOSQ. HORIZONTAL (sección de 2")
  mosquiteroVertical: 6534, // MOSQ VERTICAL (sección de 2")
};

const FIJO_3 = {
  perfiles: { escalonado: 9136, junquillo: 9112 }, // ESCALONADO, JUNQUILLO
  descuentos: D.FIJO_3,
  pijas: 6,
};

const VENTANA_3: ConfigTradicional = {
  perfiles: PERFILES_3,
  descuentos: D.CORREDIZA_3,
  herrajes: { carretilla: 'Carretilla', cierre: 'Jaladera de Embutir', pijas: 6 },
  fijoPiso: FIJO_3,
};

// Mismos perfiles que la ventana; cambian herrajes y vidrio
const PUERTA_3: ConfigTradicional = {
  perfiles: PERFILES_3,
  descuentos: D.PUERTA_CORREDIZA_3,
  herrajes: { carretilla: 'Carretilla Puerta', cierre: 'Cerradura Puerta', pijas: 8 },
  partirRiel: false,
  fijoPiso: FIJO_3,
};

const hojas = () => [...inputsHojasCorrediza({ def: 1, min: 0, max: 3 }, { def: 1, min: 1, max: 3 }), inputOrdenHojas()];
const hojasOxxo = () => inputsHojasCorrediza({ def: 2, min: 2, max: 2 }, { def: 2, min: 2, max: 2 });

export const SERIE_3: Serie = {
  id: '3',
  nombre: 'Línea 3"',
  numero: '3"',
  descripcion: 'Línea tradicional de 3": ventanas y puertas corredizas, OXXO, fijos, puerta abatible, puerta bandera y ventana compuesta. Armado con pija, cortes a 90°.',
  tipos: [] as TipoProducto[],
};

const PUERTA_ABATIBLE_3: TipoProducto = {
  id: '3-puerta-abatible',
  serieId: '3',
  categoria: 'puerta',
  nombre: 'Puerta abatible',
  descripcion: 'Con perfiles de puerta corrediza y marco de canal liso. De vidrio, duela o combinadas; el vidrio va directo en la hoja.',
  icono: 'puerta-abatible',
  aviso: 'Descuentos de corte pendientes: las piezas salen sin descuento.',
  inputs: [inputColor(), ...inputsPuerta()],
  calcular: puertaTradicional({
    perfiles: {
      marco: 8591, // CANAL LISO (sección fijo de 2"), arriba y lados
      cerco: 7847, // CERCO PUERTA
      cabezal: 7836, // CABEZAL
      zoclo: 7842, // ZOCLO PUERTA
      intermedio: 9082, // INTERMEDIO
      duela1Cara: 6617, // DUELA LISA 5
      duela2Caras: 27050, // DUELA DOBLE VISTA
    },
    descuentos: D.PUERTA_ABATIBLE_3,
    carasJunquillo: 0, // el vidrio va directo en la hoja
    bisagras: 4,
    chapa: 'Chapa Doble Manija',
    pijas: 8,
  }),
  describir: describirPuerta,
  resumen: (d) => (conVidrio(d) ? {} : { cristal: '' }),
};

const TIPOS_3: TipoProducto[] = [
  {
    id: '3-corrediza',
    serieId: '3',
    categoria: 'ventana',
    nombre: 'Corrediza',
    descripcion: 'El riel lleva 1 fija y 1 móvil (XO); las demás fijas van al piso (OXO).',
    icono: 'corrediza',
    inputs: [inputColor(), ...hojas(), inputMosquitero(), ...inputsVidrio()],
    calcular: corredizaTradicional(VENTANA_3, false),
    describir: describirCorrediza(false),
  },
  {
    id: '3-oxxo',
    serieId: '3',
    categoria: 'ventana',
    nombre: 'Corrediza OXXO',
    descripcion: '2 móviles al centro con adaptador OXXO y fijas a los lados.',
    icono: 'oxxo',
    inputs: [inputColor(), ...hojasOxxo(), inputMosquitero(), ...inputsVidrio()],
    calcular: corredizaTradicional(VENTANA_3, true),
    describir: describirCorrediza(true),
  },
  {
    id: '3-puerta-corrediza',
    serieId: '3',
    categoria: 'puerta',
    nombre: 'Puerta corrediza',
    descripcion: 'Mismos perfiles que la ventana, con herrajes de puerta.',
    icono: 'puerta-corrediza',
    inputs: [inputColor(), ...hojas(), inputMosquitero(), ...inputsVidrio()],
    calcular: corredizaTradicional(PUERTA_3, false),
    describir: describirCorrediza(false),
  },
  {
    id: '3-puerta-oxxo',
    serieId: '3',
    categoria: 'puerta',
    nombre: 'Puerta OXXO',
    descripcion: '2 móviles al centro con adaptador OXXO, herrajes de puerta.',
    icono: 'oxxo',
    inputs: [inputColor(), ...hojasOxxo(), inputMosquitero(), ...inputsVidrio()],
    calcular: corredizaTradicional(PUERTA_3, true),
    describir: describirCorrediza(true),
  },
  {
    id: '3-fijo',
    serieId: '3',
    categoria: 'ventana',
    nombre: 'Fijo',
    descripcion: 'Escalonado en los 4 lados y junquillo.',
    icono: 'fijo',
    inputs: [inputColor(), ...inputsVidrio()],
    calcular: fijoTradicional(FIJO_3),
  },
  PUERTA_ABATIBLE_3,
];

SERIE_3.tipos = [
  ...TIPOS_3,
  tipoCompuesta({
    id: '3-compuesta',
    serieId: '3',
    tipos: () => TIPOS_3,
    moldura: { ref: 10266, color: 'natural' }, // MOLDURA UNION, siempre natural
    inicial: [
      ['3-fijo', 100],
      ['3-corrediza', 'resto'],
    ],
  }),
  tipoBandera({
    id: '3-bandera',
    serieId: '3',
    puerta: PUERTA_ABATIBLE_3,
    laterales: lateralesDe(() => [SERIE_3, SERIE_4000, SERIE_3800, SERIE_2500]),
    inicial: ['3-fijo', 60],
  }),
];
