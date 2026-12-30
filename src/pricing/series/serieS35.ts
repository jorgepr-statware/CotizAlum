/**
 * SERIE S-35: ventana de proyección (línea tradicional).
 * Solo contramarco 12273 y marco colonial 12274, en los 4 lados a 45°.
 * Descuentos PENDIENTES en ../descuentos.ts (PROYECCION_S35).
 */
import * as D from '../descuentos';
import { proyeccionS35 } from '../formulas';
import { inputColor, inputsVidrio } from '../inputs';
import type { Serie } from '../types';

export const SERIE_S35: Serie = {
  id: 's35',
  nombre: 'Proyección S-35',
  numero: 'S-35',
  descripcion: 'Ventana de proyección S-35 (tradicional): contramarco y marco colonial.',
  tipos: [
    {
      id: 's35-proyeccion',
      serieId: 's35',
      categoria: 'ventana',
      nombre: 'Ventana proyección',
      descripcion: 'Contramarco y marco colonial a 45°. Operador de brazo largo y 2 bisagras Eurovent.',
      icono: 'proyeccion',
      inputs: [
        inputColor(),
        ...inputsVidrio(),
        { id: 'cierreFinal', label: 'Con cierre final', type: 'toggle', defaultValue: false },
        { id: 'mosquitero', label: 'Con mosquitero (solera 5173)', type: 'toggle', defaultValue: false },
      ],
      calcular: proyeccionS35({
        perfiles: { contramarco: 12273, marco: 12274, mosquitero: 5173 }, // CONTRAMARCO, MARCO COLONIAL, SOLERA MOSQUITERO
        descuentos: D.PROYECCION_S35,
        pijas: 6,
      }),
      describir: (d) => (d.cierreFinal === true ? 'Con cierre final' : ''),
    },
  ],
};
