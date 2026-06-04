export interface Product {
  id: string;
  typeId: string; // ID del tipo de producto (e.g., 'fijo', 'corrediza-xo')
  productName: string; // Nombre del producto (e.g., 'Ventana/Puerta_Fijo_Color_TipoDeVidrio_Grosor')
  category: 'ventana' | 'puerta'; // Categoría del producto
  typeName: string; // Nombre del tipo (e.g., 'Fijo', 'Corrediza XO')
  width: number; // En cm
  height: number; // En cm
  customFields: Record<string, any>; // Campos dinámicos según el tipo (e.g., { material: 'aluminio' })
  price?: number; // Precio calculado
  quantity?: number; // Cantidad del producto
}