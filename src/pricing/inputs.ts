/** Inputs reutilizables entre tipos de producto. */
import { getColores, getGrosoresVidrio, getTiposVidrio } from './prices';
import type { InputField } from './types';

export const inputColor = (): InputField => ({
  id: 'color',
  label: 'Color del aluminio',
  type: 'select',
  options: getColores(),
  recordar: true,
});

export const inputsVidrio = (): InputField[] => [
  { id: 'vidrio', label: 'Tipo de vidrio', type: 'select', options: getTiposVidrio(), recordar: true },
  {
    id: 'grosor',
    label: 'Grosor del vidrio',
    type: 'select',
    options: (v) => getGrosoresVidrio(String(v.vidrio ?? '')),
    recordar: true,
  },
];

/** Con mosquitero el marco pasa a riel triple. Normalmente es 1, aunque haya varias hojas móviles. */
export const inputMosquitero = (): InputField => ({
  id: 'mosquiteros',
  label: 'Mosquiteros',
  type: 'stepper',
  defaultValue: 0,
  min: 0,
  max: 4,
  ayuda: 'Con mosquitero el marco es riel triple. Hasta uno por hoja móvil.',
});

export const inputsHojasCorrediza = (fijas: { def: number; min: number; max: number }, moviles: { def: number; min: number; max: number }): InputField[] => [
  { id: 'hojasFijas', label: 'Hojas fijas', type: 'stepper', defaultValue: fijas.def, min: fijas.min, max: fijas.max },
  { id: 'hojasMoviles', label: 'Hojas móviles', type: 'stepper', defaultValue: moviles.def, min: moviles.min, max: moviles.max },
];
