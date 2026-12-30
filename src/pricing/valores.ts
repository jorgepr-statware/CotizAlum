/** Valores de los formularios (sin depender del catálogo, para usarse también en las series). */
import type { InputField, TipoProducto } from './types';

export const resolverOpciones = (input: InputField, values: Record<string, unknown>) =>
  typeof input.options === 'function' ? input.options(values) : (input.options ?? []);

/** Valores iniciales de un formulario: último valor recordado > defaultValue. */
export const valoresIniciales = (tipo: TipoProducto, recordados: Record<string, unknown>) => {
  const v: Record<string, unknown> = {};
  for (const input of tipo.inputs) {
    if (input.type === 'modulos') {
      v[input.id] = input.modulosIniciales?.(recordados) ?? [];
      continue;
    }
    if (input.type === 'lateral') {
      if (input.lateralInicial) v[input.id] = input.lateralInicial(recordados);
      continue;
    }
    if (input.recordar && recordados[input.id] !== undefined) v[input.id] = recordados[input.id];
    else if (input.defaultValue !== undefined) v[input.id] = input.defaultValue;
  }
  // Si el grosor recordado no existe para el vidrio actual, lo quitamos
  const grosor = tipo.inputs.find((i) => i.id === 'grosor');
  if (grosor && v.grosor !== undefined && !resolverOpciones(grosor, v).some((o) => o.value === v.grosor)) delete v.grosor;
  return v;
};

