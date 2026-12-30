/**
 * SERIE 1750: puerta batiente de 1 3/4" (línea tradicional).
 * Perfiles = clave del proveedor (sección "PUERTA BATIENTE DE 1 3/4"" del Excel).
 * Descuentos PENDIENTES en ../descuentos.ts (PUERTA_1750). Todo a 90°.
 */
import { lateralesDe, tipoBandera } from '../bandera';
import * as D from '../descuentos';
import { conVidrio, describirPuerta, puertaTradicional } from '../formulas';
import { inputColor, inputsPuerta } from '../inputs';
import type { Serie, TipoProducto } from '../types';
import { SERIE_2500 } from './serie2500';
import { SERIE_3 } from './serie3';
import { SERIE_3800 } from './serie3800';
import { SERIE_4000 } from './serie4000';

const PUERTA_1750: TipoProducto = {
  id: '1750-puerta-batiente',
  serieId: '1750',
  categoria: 'puerta',
  nombre: 'Puerta batiente',
  descripcion: 'De vidrio, duela, vidrio/duela, vidrio/vidrio o tableros a mano. Junquillo en las dos caras del vidrio.',
  icono: 'puerta-abatible',
  aviso: 'Descuentos de corte pendientes: las piezas salen sin descuento.',
  inputs: [inputColor(), ...inputsPuerta()],
  calcular: puertaTradicional({
    perfiles: {
      marco: 8550, // BATIENTE 1 1/2" (arriba y lados)
      cerco: 9204, // CERCO CHAPA
      cabezal: 9207, // CABEZAL
      zoclo: 9187, // ZOCLO
      intermedio: 9183, // INTERMEDIO
      junquillo: 6370, // JUNQUILLO
      duela1Cara: 6617, // DUELA LISA 5
      duela2Caras: 27050, // DUELA DOBLE VISTA
    },
    descuentos: D.PUERTA_1750,
    carasJunquillo: 2,
    bisagras: 4,
    chapa: 'Chapa Doble Manija',
    pijas: 8,
  }),
  describir: describirPuerta,
  resumen: (d) => (conVidrio(d) ? {} : { cristal: '' }),
};

export const SERIE_1750: Serie = {
  id: '1750',
  nombre: 'Serie 1750',
  numero: '1 3/4"',
  descripcion: 'Puerta batiente de 1 3/4" (tradicional) y puerta bandera. Armado con pija, cortes a 90°.',
  tipos: [
    PUERTA_1750,
    tipoBandera({
      id: '1750-bandera',
      serieId: '1750',
      puerta: PUERTA_1750,
      laterales: lateralesDe(() => [SERIE_4000, SERIE_3800, SERIE_2500, SERIE_3]),
      inicial: ['3-fijo', 60],
    }),
  ],
};
