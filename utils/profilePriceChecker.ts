// utils/profilePriceChecker.ts

export interface PriceData {
  id: number;
  nombre: string;
  medida: number;
  blanco: number;
  satinado: number;
  natural: number;
  madera: number;
  gris: number;
  [key: string]: string | number; // Para soportar más colores en el futuro
}

let PRICES_CACHE: PriceData[] = [];
let pricesLoaded = false;

/**
 * Lee el archivo JSON de precios de perfiles
 * @returns Array con los datos de precios por tipo de perfil y color
 */
export const readPricesFromJSON = async (): Promise<PriceData[]> => {
  try {
    // Importar directamente el JSON
    const data = require('../assets/precios_aluminio.json') as PriceData[];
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
 * Obtiene el precio de un perfil específico por centímetro
 * @param profileName - Nombre del perfil (ej: "FIJO")
 * @param color - Color del perfil (ej: "blanco")
 * @returns Precio por centímetro
 */
export const getProfilePrice = (profileName: string, color: string, medida: number): number => {
  const profile = PRICES_CACHE.find((p) => p.nombre.toLowerCase() === profileName.toLowerCase());
  if (!profile) {
    console.warn(`Perfil no encontrado: ${profileName}`);
    return 0;
  }
  const price = profile[color.toLowerCase() as keyof PriceData];
  
  if (typeof price !== 'number') {
    console.warn(`No se encontró precio para color: ${color}`);
    return 0;
  }

  // El precio en el JSON es por la medida completa del perfil (ej: 610cm)
  // Dividimos entre la medida para obtener el precio por cm

  const totalPrice = (price as number) / profile.medida * medida; // Multiplicamos por la medida requerida para obtener el precio total
  console.log(`Precio encontrado para perfil ${profileName} color ${color}: ${totalPrice} por ${medida}cm`);
  
  return totalPrice; // Multiplicamos por la medida requerida para obtener el precio total
};

export const getProfilePriceByID = (profileID: number, color: string, medida: number): number => {
  const profile = PRICES_CACHE.find((p) => p.id === profileID);
  if (!profile) {
    console.warn(`Perfil no encontrado con ID: ${profileID}`);
    return 0;
  }

  const price = profile[color.toLowerCase() as keyof PriceData];
  if (typeof price !== 'number') {
    console.warn(`No se encontró precio para color: ${color} en perfil ID: ${profileID}`);
    return 0;
  }
  const totalPrice = (price as number) / profile.medida * medida;
  console.log(`Precio encontrado para perfil ID ${profileID} color ${color}: ${totalPrice} por ${medida}cm`);
  return totalPrice;
};

/**
 * Obtiene todos los colores disponibles del JSON
 */
export const getAvailableColors = (pricesData: PriceData[]): string[] => {
  if (pricesData.length === 0) return [];
  
  const firstItem = pricesData[0];
  const colorColumns = Object.keys(firstItem).filter(
    (key) => !['id', 'nombre', 'medida'].includes(key)
  );
  
  return colorColumns;
};