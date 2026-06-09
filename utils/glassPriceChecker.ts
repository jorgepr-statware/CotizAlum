// utils/glassPriceChecker.ts

export interface PriceData {
  nombre: string;
  6: number;
  9: number;
  12: number;
  [key: string]: string | number; // Para soportar más tipos en el futuro
}

let PRICES_CACHE: PriceData[] = [];
let pricesLoaded = false;

/**
 * Lee el archivo JSON de precios de vidrio
 * @returns Array con los datos de precios por tipo de vidrio y espesor
 */
export const readPricesFromJSON = async (): Promise<PriceData[]> => {
  try {
    // Importar directamente el JSON
    const data = require('../assets/precios_vidrio.json') as PriceData[];
    return data;
  } catch (error) {
    console.error('Error reading prices:', error);
    return [];
  }
};

// Cargar precios al iniciar
readPricesFromJSON().then((data) => {
  PRICES_CACHE = data;
  pricesLoaded = true;
  console.log('Precios cargados:', PRICES_CACHE);
});

/**
 * Obtiene el precio de un tipo de vidrio específico por centímetro
 * @param glassType - Nombre del tipo de vidrio (ej: "templado")
 * @param glassThickness - Espesor del vidrio (ej: 6)
 * @param medida - Medida requerida (en cm)
 * @returns Precio por centímetro
 */
export const getGlassPrice = (glassType: string, glassThickness: number, medida: number): number => {
  const profile = PRICES_CACHE.find((p) => p.nombre.toLowerCase() === glassType.toLowerCase());
  if (!profile) {
    console.warn(`Tipo de vidrio no encontrado: ${glassType}`);
    return 0;
  }
  const price = profile[glassThickness.toString() as keyof PriceData];
  
  if (typeof price !== 'number') {
    console.warn(`No se encontró precio para espesor: ${glassThickness}`);
    return 0;
  }

  const totalPrice = (price as number) * (medida / 10000); // Convertimos cm² a m² dividiendo por 10,000
  // En el JSON el precio es por metro cuadrado de vidrio, por lo que calculamos el precio total multiplicando por el área (medida)
  console.log(`Precio encontrado para vidrio ${glassType} espesor ${glassThickness}: ${totalPrice} por ${medida}cm²`);
  return totalPrice; // Convertimos cm² a m² dividiendo por 10,000
};

/**
 * Obtiene todos los tipos de vidrio disponibles del JSON
 */
export const getAvailableGlassTypes = (pricesData: PriceData[]): string[] => {
  if (pricesData.length === 0) return [];
  
  const firstItem = pricesData[0];
  const glassTypeColumns = Object.keys(firstItem).filter(
    (key) => !['id', 'nombre', 'medida'].includes(key)
  );
  
  return glassTypeColumns;
};

export const getAvailableGlassThicknesses = (pricesData: PriceData[]): number[] => {
  if (pricesData.length === 0) return [];

  const firstItem = pricesData[0];

  const thicknessColumns = Object.keys(firstItem).filter(
    (key) => !['id', 'nombre', 'medida'].includes(key) && !isNaN(Number(key))
  ).map(Number);

  return thicknessColumns;
};