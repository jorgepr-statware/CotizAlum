// utils/aditamentosPriceChecker.ts

export interface AdimentoData {
  id: string;
  nombre: string;
  precio: number;
}

let ADITAMENTOS_CACHE: AdimentoData[] = [];
let aditamentosLoaded = false;

/**
 * Lee el archivo JSON de precios de aditamentos
 * @returns Array con los datos de precios de aditamentos
 */
export const readAditamentosFromJSON = async (): Promise<AdimentoData[]> => {
  try {
    const data = require('../assets/precios_aditamentos.json') as AdimentoData[];
    
    return data;
  } catch (error) {
    console.error('Error reading aditamentos:', error);
    return [];
  }
};

// Cargar aditamentos al iniciar
readAditamentosFromJSON().then((data) => {
  ADITAMENTOS_CACHE = data;
  aditamentosLoaded = true;
  console.log('Aditamentos cargados:', ADITAMENTOS_CACHE);
});

/**
 * Obtiene el precio de un aditamento específico por unidad
 * @param adimentoName - Nombre del aditamento (ej: "Felpa", "Vinil")
 * @returns Precio por unidad
 */
export const getAdimentoPrice = (adimentoName: string): number => {
  const adimento = ADITAMENTOS_CACHE.find((a) => a.nombre.toLowerCase() === adimentoName.toLowerCase());
  if (!adimento) {
    console.warn(`Aditamento no encontrado: ${adimentoName}`);
    return 0;
  }
  return adimento.precio;
};

/**
 * Obtiene el precio de un aditamento por ID
 * @param adimentoID - ID del aditamento
 * @returns Precio por unidad
 */
export const getAdimentoPriceByID = (adimentoID: string): number => {
  const adimento = ADITAMENTOS_CACHE.find((a) => a.id === adimentoID);
  if (!adimento) {
    console.warn(`Aditamento no encontrado con ID: ${adimentoID}`);
    return 0;
  }
  return adimento.precio;
};

/**
 * Obtiene todos los aditamentos disponibles
 */
export const getAllAditamentos = (): AdimentoData[] => {
  return ADITAMENTOS_CACHE;
};

// ===== FUNCIONES DE CÁLCULO POR TIPO DE ADITAMENTO =====

/**
 * Calcula el costo de Vinil basado en cantidad de hojas y perímetro de cristales
 * Vinil es perimetral por el área de cristales por hoja
 * Template: Modifica el cálculo según el perímetro real de cristales
 * @param perimeter - Perímetro total de cristales en cm (aproximado según tipo y medidas)
 * @returns Costo total de vinil
 */
export const calculateVinilCost = (perimeter: number): number => {
  const vinilPrice = getAdimentoPrice('Vinil');
  
  const perimeterMeters = perimeter / 100; // Convertir cm a metros
  const price = perimeterMeters * vinilPrice;
  return price;
};

/**
 * Calcula el costo de Felpa basado en cantidad de hojas
 * Felpa es perimetral por hoja
 * Template: Modifica el cálculo según el perímetro real por hoja
 * @param perimeter - Perímetro total de hojas en cm (aproximado según tipo y medidas)
 * @returns Costo total de felpa
 */
export const calculateFelpaCost = (perimeter: number): number => {
  const felpaPrice = getAdimentoPrice('Felpa');
  
  const perimeterMeters = perimeter / 100; // Convertir cm a metros
  const price = perimeterMeters * felpaPrice;
  return price;
};

/**
 * Calcula el costo de Pijas basado en la ventana
 * Pijas: 6 por ventana (cantidad fija)
 * @returns Costo total de pijas
 */
export const calculatePijaCost = (): number => {
  const pijaPrice = getAdimentoPrice('Pija');
  // Pijas: 6 por ventana
  const quantity = 6;
  return pijaPrice * quantity;
};

/**
 * Calcula el costo de Taquetes basado en la ventana
 * Taquetes: 6 por ventana (cantidad fija)
 * @returns Costo total de taquetes
 */
export const calculateTaqueteCost = (): number => {
  const taquetePrice = getAdimentoPrice('Taquete');
  // Taquetes: 6 por ventana
  const quantity = 6;
  return taquetePrice * quantity;
};

/**
 * Calcula el costo de Escuadras de Alineación basado en cantidad de hojas
 * Escuadra de alineación: 8 por hoja
 * @param movileLeaves - Cantidad de hojas móviles
 * @param fixedLeaves - Cantidad de hojas fijas
 * @returns Costo total de escuadras de alineación
 */
export const calculateEscuadraAlineacionCost = (movileLeaves: number, fixedLeaves: number): number => {
  const escuadraPrice = getAdimentoPrice('Escuadra de Alineacion');
  const totalLeaves = movileLeaves + fixedLeaves;
  // Escuadra de alineación: 8 por hoja
  const quantity = totalLeaves * 8;
  return escuadraPrice * quantity;
};

/**
 * Calcula el costo de Escuadras Universales basado en cantidad de hojas y marco
 * Escuadra universal: 4 por hoja + 8 por marco, + 4 por cada riel extra (si lleva adaptador riel)
 * @param movileLeaves - Cantidad de hojas móviles
 * @param fixedLeaves - Cantidad de hojas fijas
 * @param extraRails - Cantidad de rieles extra (adaptador riel), default 0
 * @returns Costo total de escuadras universales
 */
export const calculateEscuadraUniversalCost = (movileLeaves: number, fixedLeaves: number, extraRails: number = 0): number => {
  const escuadraPrice = getAdimentoPrice('Escuadra Universal');
  const totalLeaves = movileLeaves + fixedLeaves;
  // Escuadra universal: 4 por hoja + 8 por marco + 4 por cada riel extra
  const quantity = (totalLeaves * 4) + 8 + (extraRails * 4);
  return escuadraPrice * quantity;
};

/**
 * Calcula el costo de Kit de Topes basado en cantidad de hojas
 * Kit de topes: 1 por ventana de 2 hojas, 2 kits por ventana de 4 hojas
 * @param movileLeaves - Cantidad de hojas móviles
 * @param fixedLeaves - Cantidad de hojas fijas
 * @returns Costo total de kit de topes
 */
export const calculateKitTopesCost = (movileLeaves: number, fixedLeaves: number): number => {
  const kitTopesPrice = getAdimentoPrice('Kit de Topes');
  const totalLeaves = movileLeaves + fixedLeaves;
  // Kit de topes: 1 por ventana de 2 hojas, si es de 4 hojas son 2 kits
  const quantity = Math.ceil(totalLeaves / 2);
  return kitTopesPrice * quantity;
};

/**
 * Calcula el costo de Uneros basado en cantidad de mosquiteros
 * Uñero: 1 por cada hoja móvil que lleve mosquitero
 * @param movileLeaves - Cantidad de hojas móviles
 * @param hasScreenDoor - Si la ventana lleva mosquitero (true/false), default false
 * @returns Costo total de uneros
 */
export const calculateUneroCost = (movileLeaves: number, hasScreenDoor: boolean = false): number => {
  const uneroPrice = getAdimentoPrice('Unero');
  // Uñero: 1 por mosquitero, calculado por hoja móvil
  const quantity = hasScreenDoor ? Math.max(0, movileLeaves) : 0;
  return uneroPrice * quantity;
};

/**
 * Calcula el costo de Tela Mosquitera basada en el area de hojas moviles 
 * Tela Mosquitera: 1 por hoja movil, area de cada hoja en m2
 * @param movileLeaves - Cantidad de hojas móviles
 * @param areaPerLeaf - Area de cada hoja movil en m2
 * @returns Costo total de tela mosquitera
 */
export const calculateTelaMosquiteraCost = (areaPerLeaf: number): number => {
  const telaMosquiteraPrice = getAdimentoPrice('Tela Mosquitera');
  //cambiar el area a m2 para multiplicar por el precio de tela mosquitera
  const areaInSquareMeters = areaPerLeaf / 10000;
  return telaMosquiteraPrice * areaInSquareMeters;
}

/**
 * Calcula el costo de Jaladeras de Embutir basado en el tipo de cierre
 * Jaladera de embutir: 1 en XO y 2 en OXXO (Cierre embutido)
 * @param movileLeaves - Cantidad de hojas móviles (no usado en cálculo)
 * @param fixedLeaves - Cantidad de hojas fijas (no usado en cálculo)
 * @param closureType - Tipo de cierre: 'XO', 'OXXO', o null si no lleva cierre embutido, default null
 * @returns Costo total de jaladeras
 */
export const calculateJaladeraEmbutirCost = (movileLeaves: number, closureType: string | null = null): number => {
  var jaladeraPrice = getAdimentoPrice('Jaladera de Embutir');
  // Jaladera de embutir: 1 en XO y 2 en OXXO

  let quantity = 0;
  if(movileLeaves > 0) quantity = 1;

  if (closureType === 'XX' || closureType === 'OXXO') quantity = 2;
  else if (closureType === 'abatible') 
    {
      quantity = 1;
      jaladeraPrice = getAdimentoPrice('Jaladera Abatible'); // Si es abatible, usamos otro tipo de jaladera
    }
  
  
  console.log(`Calculando jaladera de embutir para cierre: ${closureType} con ${movileLeaves} hojas móviles, fueron asignadas ${quantity} jaladeras`);

  return jaladeraPrice * quantity;
};

/**
 * Calcula el costo de Carretillas basado en cantidad de hojas móviles
 * Carretillas: 2 por hoja corrediza (móvil). Las calzas no se calculan.
 * @param movileLeaves - Cantidad de hojas móviles
 * @param fixedLeaves - Cantidad de hojas fijas (no usado en cálculo)
 * @returns Costo total de carretillas
 */
export const calculateCarretillaCost = (movileLeaves: number): number => {
  const carretillaPrice = getAdimentoPrice('Carretilla');
  // Carretillas: 2 por hoja corrediza (hoja móvil)
  const quantity = movileLeaves * 2;
  return carretillaPrice * quantity;
};

/**
 * Calcula el costo total de todos los aditamentos
 * @param movileLeaves - Cantidad de hojas móviles
 * @param fixedLeaves - Cantidad de hojas fijas
 * @param options - Objeto con opciones adicionales:
 *   - vinilPerimeter: perímetro total de cristales en cm (para vinil)
 *   - felpaPerimeterPerLeaf: perímetro de cada hoja en cm (para felpa)
 *   - extraRails: cantidad de rieles extra / adaptadores (para escuadra universal)
 *   - hasScreenDoor: si lleva mosquitero (para uñero)
 *   - closureType: tipo de cierre 'XO', 'OXXO' o null (para jaladera embutir)
 * @returns Objeto con el costo de cada aditamento y total
 */
export const calculateTotalAdimentosCost = (
  movileLeaves: number,
  fixedLeaves: number,
  windowWidth: number,
  windowHeight: number,
  options: {
    vinilPerimeter: number;
    felpaPerimeter: number;
    extraRails?: number;
    hasScreenDoor?: boolean;
    mosquiteroArea: number;
    closureType?: string | null;
  } = {
    vinilPerimeter: 0,
    felpaPerimeter: 0,
    extraRails: 0,
    hasScreenDoor: false,
    closureType: null,
    mosquiteroArea: 0,
  }
) => {
  let precioMosquitero = 0.0;
  if (options.hasScreenDoor && movileLeaves > 0) {
    
    precioMosquitero = calculateTelaMosquiteraCost(options.mosquiteroArea);
  }

  const costs = {
    carretilla: calculateCarretillaCost(movileLeaves),
    vinil: calculateVinilCost(options.vinilPerimeter), // Usamos el perímetro total de hojas como valor por defecto para vinil
    felpa: calculateFelpaCost(options.felpaPerimeter),
    pija: calculatePijaCost(),
    taquete: calculateTaqueteCost(),
    escuadraAlineacion: calculateEscuadraAlineacionCost(movileLeaves, fixedLeaves),
    escuadraUniversal: calculateEscuadraUniversalCost(movileLeaves, fixedLeaves, options.extraRails),
    kitTopes: calculateKitTopesCost(movileLeaves, fixedLeaves),
    unero: calculateUneroCost(movileLeaves, options.hasScreenDoor),
    jaladeraEmbutir: calculateJaladeraEmbutirCost(movileLeaves, options.closureType),
    telaMosquitera: precioMosquitero,
  };

  console.log('Costos individuales de aditamentos:', costs);
  const total = Object.values(costs).reduce((sum, cost) => sum + cost, 0);
  console.log('Costo total de aditamentos:', total);

  return {
    ...costs,
    total,
  };
};
