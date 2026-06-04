/**
 * Configuración centralizada para tipos de productos (ventanas y puertas).
 * Permite agregar nuevos tipos, sus opciones de input, y lógica de cálculo.
 */

export type InputFieldType = 'text' | 'number' | 'select';

export interface InputField {
  id: string;
  label: string;
  type: InputFieldType;
  required: boolean;
  placeholder?: string;
  options?: { label: string; value: string }[]; // Para select
  defaultValue?: string | number;
  min?: number; // Valor mínimo para campos number
  max?: number; // Valor máximo para campos number
}

export interface ProductTypeConfig {
  id: string;
  category: 'ventana' | 'puerta'; // Categoría para saber dónde está la imagen
  name: string; // e.g., "Fijo", "Corrediza XO"
  image: string; // Nombre de imagen, e.g., "fijo.png"
  description: string; // Descripción breve
  inputs: InputField[]; // Campos dinámicos según el tipo
  calculatePrice?: (data: Record<string, any>) => number; // Función opcional para calcular precio
  requiredProfiles?: string[]; // Perfiles del JSON necesarios para este producto
}

import { getProfilePrice } from '../utils/profilePriceChecker';
import { getGlassPrice } from '../utils/glassPriceChecker';
import glassData from '../assets/precios_vidrio.json';
import { calculateTotalAdimentosCost } from '@/utils/aditamentosPriceChecker';

/**
 * Opciones de colores de aluminio disponibles
 * Se actualiza manualmente según los colores disponibles en precios_aluminio.json
 */
const ALUMINUM_COLOR_OPTIONS: { label: string; value: string }[] = [
  { label: 'Blanco', value: 'blanco' },
  { label: 'Natural', value: 'natural' },
  { label: 'Satinado', value: 'satinado' },
  { label: 'Madera', value: 'madera' },
  { label: 'Negro', value: 'negro' },
];

const DESCUENTO_VIDRIO = 5;
const DESCUENTO_TRASLAPE = 6.5; // por pieza
const DESCUENTO_PERFIL_HOJA_VENTANA_VERTICAL = 6.2; // por pieza

/**
 * Obtiene las opciones de colores de aluminio
 */
export const getAluminumColorOptions = (): { label: string; value: string }[] => {
  return ALUMINUM_COLOR_OPTIONS;
};

/**
 * Obtiene los tipos de vidrio disponibles desde el JSON
 */
export const getGlassTypeOptions = (): { label: string; value: string }[] => {
  return glassData.map((glass) => ({
    label: glass.nombre,
    value: glass.nombre, // Mantener el nombre original como value
  }));
};

/**
 * Obtiene los grosores disponibles para un tipo de vidrio específico
 */
export const getGlassThicknessOptions = (glassType: string): { label: string; value: string }[] => {
  // Encontrar el objeto de vidrio que coincida por nombre exacto
  const glassObj = glassData.find((glass) => glass.nombre === glassType);
  
  if (!glassObj) return [];

  // Extraer los grosores (todas las claves excepto 'nombre')
  const thicknesses = Object.keys(glassObj)
    .filter((key) => key !== 'nombre')
    .map((thickness) => ({
      label: `${thickness} mm`,
      value: thickness,
    }));

  return thicknesses;
};

/**
 * Genera inputs comunes para productos con vidrio
 */
const createGlassInputs = (): InputField[] => [
  {
    id: 'color',
    label: 'Color del Material',
    type: 'select',
    required: true,
    options: getAluminumColorOptions(),
  },
  {
    id: 'vidrio',
    label: 'Tipo de Vidrio',
    type: 'select',
    required: true,
    options: getGlassTypeOptions(),
  },
  {
    id: 'grosor-vidrio',
    label: 'Grosor del Vidrio (mm)',
    type: 'select',
    required: true,
    options: getGlassThicknessOptions('CLARO'), // Por defecto mostramos opciones de CLARO
  },
];

/**
 * Configuración de ventanas disponibles.
 * Agregar nuevos tipos aquí es lo único necesario.
 */
export const WINDOW_TYPES: ProductTypeConfig[] = [
  {
    id: 'fijo',
    category: 'ventana',
    name: 'Fijo',
    image: 'fijo.png',
    description: 'Ventana fija sin apertura',
    requiredProfiles: ['FIJO'],
    inputs: createGlassInputs(),
    calculatePrice: (data) => {
      // Calcular perímetro en cm (todos los lados usan el perfil FIJO)
      const perimeter = (data.width + data.height) * 2;
      const area = data.width * data.height;
      
      // Obtener precio del perfil FIJO según el color
      const profilePrice = getProfilePrice('FIJO', data.color, perimeter);
      const glassPrice = getGlassPrice(data.vidrio, parseInt(data['grosor-vidrio']), area); // Ejemplo de vidrio templado de 6mm
      
      if (profilePrice === 0) {
        console.warn(`No se pudo obtener precio para FIJO color ${data.color}`);
        return 0;
      }
      
      // Precio total = perímetro (cm) * precio_por_cm
      return profilePrice + glassPrice; // Sumamos el precio del vidrio al precio del perfil
    },
  },
  {
    id: 'corrediza-xo',
    category: 'ventana',
    name: 'Corrediza XO',
    image: 'corrediza-xo.png',
    description: 'Ventana corrediza con 2 hojas (1 fija, 1 móvil)',
    inputs: [
      {
        id: 'color',
        label: 'Color del Material',
        type: 'select',
        required: true,
        options: getAluminumColorOptions(),
      },
      {
        id: 'cantidad-hojas-fijas',
        label: 'Cantidad de hojas fijas',
        type: 'number',
        required: true,
        defaultValue: 1,
        min: 1,
        max: 2
      },
      {
        id: 'cantidad-hojas-moviles',
        label: 'Cantidad de hojas móviles',
        type: 'number',
        required: true,
        defaultValue: 1,
        min: 1,
      },
      {
        id: 'vidrio',
        label: 'Tipo de Vidrio',
        type: 'select',
        required: true,
        options: getGlassTypeOptions(),
      },
      {
        id: 'grosor-vidrio',
        label: 'Grosor del Vidrio (mm)',
        type: 'select',
        required: true,
        options: getGlassThicknessOptions('CLARO'),
      },
    ],
    calculatePrice: (data) => {
      const perimetroMarco = (data.width + data.height) * 2;

      const areaVidrio = (data.width - DESCUENTO_VIDRIO) * (data.height - DESCUENTO_VIDRIO);
      const hojasTotales = (data['cantidad-hojas-fijas'] || 0) + (data['cantidad-hojas-moviles'] || 0);
      const anchoHoja = data.width / hojasTotales; // Asumimos que las hojas dividen el ancho total

      const perimetroHoja = (anchoHoja + data.height - DESCUENTO_PERFIL_HOJA_VENTANA_VERTICAL) * 2; // Perímetro de cada hoja para aditamentos
      const perimetroTotalHojas = perimetroHoja * hojasTotales; // Perímetro total de todas las hojas para vinil y felpa

      // Traslape se usa solo para la parte donde se juntan 2 hojas fijas o moviles
      const medidaTraslape = data.height - DESCUENTO_TRASLAPE * 2 * (hojasTotales - 1); // 2 hojas, 2 alturas, 3 hojas 4 alturas, 4 hojas 6 alturas, etc.

      const perimetroFelpa = perimetroTotalHojas * 2 + perimetroMarco;


      // adaptador traslape = donde chocan las hojas si son 3 hojas, serian 4 alturas.
      // aditamentos: carretillas 2 por hoja corrediza, 2 calzas por hoja fija, vinil es perimetral por el area de cristales por hoja, felpa es perimetral por hoja,
      // pijas y taquetes 6 por ventana, escuadra de alineacion lleva 8 por hoja, escuadra universal lleva 4 por hoja y 8 por marco, si lleva mas adaptador riel es 4 por cada riel extra
      // 1 Kit por ventana de 2 hojas, si es de 4 hojas son 2 kits. Y no calculamos la calza.
      // 1 Uñero por mosquitero.
      // 1 Jaladera de embutir en XO y 2 en OXXO. (Cierre embutido)

      // Felpa rollo = 200m
      // Vinil rollo = 10 pesos el metro.
      // Pijas = 100 pijas por 60 pesos
      // Taquetes =  100 taquetes por 40 pesos
      // Escuadra de alineacion = 2 c/una
      // Escuadra universal (boton) = 15 c/una
      // Carretilla = 110 c/una

      const marcoPrice = getProfilePrice('MARCO PERIMETRAL TRIPLE', data.color, perimetroMarco);
      const traslapePrice = getProfilePrice('ADAPTADOR TRASLAPE', data.color, medidaTraslape);
      const perfilHojaPrice = getProfilePrice('HOJA PERIMETRAL BOLEADA', data.color, perimetroTotalHojas);


      const glassPrice = getGlassPrice(data.vidrio, parseInt(data['grosor-vidrio']), areaVidrio);
      const aditamentosPrice = calculateTotalAdimentosCost(
        data['cantidad-hojas-moviles'] || 0,
        data['cantidad-hojas-fijas'] || 0,
        data.width,
        data.height,
        {
          vinilPerimeter: perimetroTotalHojas,
          felpaPerimeter: perimetroFelpa,
          hasScreenDoor: false, // Aquí podríamos agregar una opción para mosquitero si es necesario
          extraRails: Math.max(0, hojasTotales - 2), // Si hay más de 2 hojas, se necesitan rieles extra
          closureType: 'embutido', // Asumimos cierre embutido para este tipo de ventana
        }
      ).total;

      const price = marcoPrice + traslapePrice + perfilHojaPrice + glassPrice + aditamentosPrice;

      return price;
    },
  },
  {
    id: 'corrediza-oxxo',
    category: 'ventana',
    name: 'Corrediza OXXO',
    image: 'corrediza-oxxo.png',
    description: 'Ventana corrediza con 4 hojas',
    inputs: [
      {
        id: 'color',
        label: 'Color del Material',
        type: 'select',
        required: true,
        options: getAluminumColorOptions(),
      },
    ],
    calculatePrice: (data) => {
      const perimetroMarco = (data.width + data.height) * 2;

      const areaVidrio = (data.width - DESCUENTO_VIDRIO) * (data.height - DESCUENTO_VIDRIO);
      const hojasTotales = (data['cantidad-hojas-fijas'] || 0) + (data['cantidad-hojas-moviles'] || 0);
      const anchoHoja = data.width / hojasTotales; // Asumimos que las hojas dividen el ancho total

      const perimetroHoja = (anchoHoja + data.height - DESCUENTO_PERFIL_HOJA_VENTANA_VERTICAL) * 2; // Perímetro de cada hoja para aditamentos
      const perimetroTotalHojas = perimetroHoja * hojasTotales; // Perímetro total de todas las hojas para vinil y felpa

      // Traslape se usa solo para la parte donde se juntan 2 hojas fijas o moviles
      const medidaTraslape = data.height - DESCUENTO_TRASLAPE * 2 * (hojasTotales - 2); // 4 hojas, 4 alturas, 5 hojas 6 alturas, 6 hojas 8 alturas, etc.
      const medidaAdaptadorOXXO = data.height - DESCUENTO_TRASLAPE;
      const perimetroFelpa = perimetroTotalHojas * 2 + perimetroMarco;

      const marcoPrice = getProfilePrice('MARCO PERIMETRAL TRIPLE', data.color, perimetroMarco);
      const traslapePrice = getProfilePrice('ADAPTADOR TRASLAPE', data.color, medidaTraslape);
      const perfilHojaPrice = getProfilePrice('HOJA PERIMETRAL BOLEADA', data.color, perimetroTotalHojas);
      const adaptadorOXXOPrice = getProfilePrice('ADAPTADOR OXXO', data.color, medidaAdaptadorOXXO);


      const glassPrice = getGlassPrice(data.vidrio, parseInt(data['grosor-vidrio']), areaVidrio);
      const aditamentosPrice = calculateTotalAdimentosCost(
        data['cantidad-hojas-moviles'] || 0,
        data['cantidad-hojas-fijas'] || 0,
        data.width,
        data.height,
        {
          vinilPerimeter: perimetroTotalHojas,
          felpaPerimeter: perimetroFelpa,
          hasScreenDoor: false, // Aquí podríamos agregar una opción para mosquitero si es necesario
          extraRails: Math.max(0, hojasTotales - 2), // Si hay más de 2 hojas, se necesitan rieles extra
          closureType: 'embutido', // Asumimos cierre embutido para este tipo de ventana
        }
      ).total;

      const price = marcoPrice + traslapePrice + perfilHojaPrice + glassPrice + aditamentosPrice + adaptadorOXXOPrice;

      return price;
    },
  },
  {
    id: 'corrediza-doble',
    category: 'ventana',
    name: 'Corrediza Doble',
    image: 'corrediza-doble.png',
    description: 'Ventana corrediza con 3 hojas (1 fija, 2 móviles)',
    inputs: [
      {
        id: 'color',
        label: 'Color del Material',
        type: 'select',
        required: true,
        options: getAluminumColorOptions(),
      },
      {
        id: 'cantidad-hojas',
        label: 'Cantidad de hojas',
        type: 'number',
        required: true,
        defaultValue: 3,
        min: 1,
      },
    ],
    calculatePrice: (data) => {
      const perimetroMarco = (data.width + data.height) * 2;

      const areaVidrio = (data.width - DESCUENTO_VIDRIO) * (data.height - DESCUENTO_VIDRIO);
      const hojasTotales = (data['cantidad-hojas-fijas'] || 0) + (data['cantidad-hojas-moviles'] || 0);
      const anchoHoja = data.width / hojasTotales; // Asumimos que las hojas dividen el ancho total

      const perimetroHoja = (anchoHoja + data.height - DESCUENTO_PERFIL_HOJA_VENTANA_VERTICAL) * 2; // Perímetro de cada hoja para aditamentos
      const perimetroTotalHojas = perimetroHoja * hojasTotales; // Perímetro total de todas las hojas para vinil y felpa

      // Traslape se usa solo para la parte donde se juntan 2 hojas fijas o moviles
      const medidaTraslape = data.height - DESCUENTO_TRASLAPE * 2 * (hojasTotales - 1); // 2 hojas, 2 alturas, 3 hojas 4 alturas, 4 hojas 6 alturas, etc.

      const perimetroFelpa = perimetroTotalHojas * 2 + perimetroMarco;

      const marcoPrice = getProfilePrice('MARCO PERIMETRAL TRIPLE', data.color, perimetroMarco);
      const traslapePrice = getProfilePrice('ADAPTADOR TRASLAPE', data.color, medidaTraslape);
      const perfilHojaPrice = getProfilePrice('HOJA PERIMETRAL BOLEADA', data.color, perimetroTotalHojas);


      const glassPrice = getGlassPrice(data.vidrio, parseInt(data['grosor-vidrio']), areaVidrio);
      const aditamentosPrice = calculateTotalAdimentosCost(
        data['cantidad-hojas-moviles'] || 0,
        data['cantidad-hojas-fijas'] || 0,
        data.width,
        data.height,
        {
          vinilPerimeter: perimetroTotalHojas,
          felpaPerimeter: perimetroFelpa,
          hasScreenDoor: false, // Aquí podríamos agregar una opción para mosquitero si es necesario
          extraRails: Math.max(0, hojasTotales - 2), // Si hay más de 2 hojas, se necesitan rieles extra
          closureType: 'embutido', // Asumimos cierre embutido para este tipo de ventana
        }
      ).total;

      const price = marcoPrice + traslapePrice + perfilHojaPrice + glassPrice + aditamentosPrice;

      return price;
    },
  },
  {
    id: 'abatible',
    category: 'ventana',
    name: 'Abatible',
    image: 'abatible.png',
    description: 'Ventana abatible que se abre hacia adentro o afuera',
    inputs: [
      {
        id: 'color',
        label: 'Color del Material',
        type: 'select',
        required: true,
        options: getAluminumColorOptions(),
      },
      {
        id: 'direccion-apertura',
        label: 'Dirección de apertura',
        type: 'select',
        required: true,
        options: [
          { label: 'Hacia adentro', value: 'inward' },
          { label: 'Hacia afuera', value: 'outward' },
        ],
      },
    ],
    calculatePrice: (data) => {
      const basePrice: Record<string, number> = {
        blanco: 700,
        natural: 720,
        satinado: 740,
        madera: 780,
        negro: 760,
      };
      const price = basePrice[data.color] || 0;
      return (data.width * data.height * price) / 10000;
    },
  },
];

/**
 * Configuración de puertas disponibles.
 * Se puede expandir fácilmente.
 */
export const DOOR_TYPES: ProductTypeConfig[] = [
  {
    id: 'puerta-simple',
    category: 'puerta',
    name: 'Puerta Simple',
    image: 'puerta-simple.png',
    description: 'Puerta de una hoja',
    inputs: [
      {
        id: 'color',
        label: 'Color del Material',
        type: 'select',
        required: true,
        options: getAluminumColorOptions(),
      },
    ],
    calculatePrice: (data) => {
      const basePrice: Record<string, number> = {
        blanco: 800,
        natural: 820,
        satinado: 840,
        madera: 880,
        negro: 860,
      };
      const price = basePrice[data.color] || 0;
      return (data.width * data.height * price) / 10000;
    },
  },
];

/**
 * Función auxiliar para obtener todas las configuraciones de productos.
 */
export const getAllProductTypes = (): ProductTypeConfig[] => {
  return [...WINDOW_TYPES, ...DOOR_TYPES];
};

/**
 * Función auxiliar para obtener configuración por ID.
 */
export const getProductTypeConfig = (typeId: string): ProductTypeConfig | undefined => {
  return getAllProductTypes().find((type) => type.id === typeId);
};