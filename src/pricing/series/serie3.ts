/**
 * LÍNEA DE 3" (TRADICIONAL)
 * Perfiles = clave del proveedor en precios_aluminio.json (hoja TRADICIONAL del Excel).
 * Descuentos POR CONFIRMAR en ../descuentos.ts (CORREDIZA_3, PUERTA_CORREDIZA_3, FIJO_3).
 */
import * as D from '../descuentos';
import { corredizaTradicional, describirCorrediza, fijoTradicional, type ConfigTradicional } from '../formulas';
import { inputColor, inputMosquitero, inputOrdenHojas, inputsHojasCorrediza, inputsVidrio } from '../inputs';
import type { Serie } from '../types';

const MARCO = {
  jamba: 7826, // JAMBA
  jambaMosquitero: 7862, // JAMBA C/MOSQ
  riel: 9957, // RIEL S/MOSQ
  rielMosquitero: 9272, // RIEL C/MOSQ
  cabezal: 7836, // CABEZAL
  cercoFijo: 8681, // CERCO FIJO
  adaptadorOxxo: 7828, // ADAPTADOR OXXO
  mosquiteroHorizontal: 6533, // MOSQ. HORIZONTAL (sección de 2")
  mosquiteroVertical: 6534, // MOSQ VERTICAL (sección de 2")
};

const VENTANA_3: ConfigTradicional = {
  perfiles: { ...MARCO, zoclo: 7835, cerco: 7843, traslape: 7844 }, // ZOCLO VENTANA, CERCO VENTANA, TRASLAPE VENTANA
  descuentos: D.CORREDIZA_3,
  herrajes: { carretilla: 'Carretilla', cierre: 'Jaladera de Embutir', pijas: 6 },
};

const PUERTA_3: ConfigTradicional = {
  // Perfiletto: en la puerta el zoclo de puerta va arriba y abajo
  perfiles: { ...MARCO, cabezal: 7842, zoclo: 7842, cerco: 7847, traslape: 7848 }, // ZOCLO PUERTA, CERCO PUERTA, TRASLAPE PUERTA
  descuentos: D.PUERTA_CORREDIZA_3,
  herrajes: { carretilla: 'Carretilla Puerta', cierre: 'Cerradura Puerta', pijas: 8 },
  partirRiel: false,
};

const hojas = () => [...inputsHojasCorrediza({ def: 1, min: 0, max: 3 }, { def: 1, min: 1, max: 2 }), inputOrdenHojas()];
const hojasOxxo = () => inputsHojasCorrediza({ def: 2, min: 2, max: 2 }, { def: 2, min: 2, max: 2 });

export const SERIE_3: Serie = {
  id: '3',
  nombre: 'Línea 3"',
  numero: '3"',
  descripcion: 'Línea tradicional de 3": ventanas y puertas corredizas, OXXO y fijos. Armado con pija, cortes a 90°.',
  tipos: [
    {
      id: '3-corrediza',
      serieId: '3',
      categoria: 'ventana',
      nombre: 'Corrediza',
      descripcion: 'XO, XX, XOX, OXO. Riel de 2 carriles.',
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
      descripcion: 'Con cerco, zoclo y traslape de puerta. XO, XX, XOX, OXO.',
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
      descripcion: 'Con perfiles de puerta. 2 móviles al centro con adaptador OXXO.',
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
      descripcion: 'Bolsa a los lados, escalonado abajo, canal arriba y junquillo.',
      icono: 'fijo',
      inputs: [inputColor(), ...inputsVidrio()],
      calcular: fijoTradicional({
        perfiles: { bolsa: 9135, escalonado: 9136, canal: 9114, junquillo: 9112 }, // BOLSA, ESCALONADO, CANAL LISO, JUNQUILLO
        descuentos: D.FIJO_3,
        pijas: 6,
      }),
    },
  ],
};
