# AGENTS.md

## Propósito
Este archivo ayuda a los agentes de IA a entender rápidamente el proyecto y a ser productivos con cambios reales en la aplicación.

## Contexto del proyecto
- Proyecto Expo React Native creado con `create-expo-app`.
- Usa `expo-router` y routing basado en archivos dentro de la carpeta `app/`.
- El objetivo principal es un cotizador para ventanas y puertas: seleccionar tipo, ingresar medidas, agregar al listado de cotización, editar o eliminar items, confirmar cotización y generar un PDF con los datos.

## Comandos clave
- `npm install` — instala dependencias.
- `npm start` — inicia el servidor de desarrollo de Expo.
- `npm run android` — inicia en Android.
- `npm run ios` — inicia en iOS.
- `npm run web` — inicia en la web.
- `npm run lint` — ejecuta ESLint.

## Archivos y carpetas importantes
- `app/index.tsx` — pantalla principal de cotización con lista de productos.
- `app/select-product.tsx` — pantalla para seleccionar tipo de producto (ventana o puerta).
- `app/add-product.tsx` — pantalla dinámica para agregar productos con campos específicos según el tipo.
- `app/edit-product.tsx` — pantalla para editar dimensiones de un producto existente.
- `app/_layout.tsx` — layout raíz del router.
- `app/(tabs)/` — puede contener pestañas o pantallas principales si se trabaja con navegación en pestañas.
- `assets/images/ventanas/` — imágenes de tipos de ventanas.
- `assets/images/puertas/` — imágenes de tipos de puertas.
- `config/productTypes.ts` — configuración centralizada de tipos de productos, campos y cálculos.
- `hooks/useQuote.ts` — hook personalizado para manejar el estado de la cotización.
- `types.ts` — definiciones de tipos TypeScript.
- `theme.ts` — estilos globales y colores.
- `package.json` — dependencias y scripts.

## Flujo de la aplicación
1. Pantalla de cotización (`app/index.tsx`) con lista de items agregados, botones para editar/eliminar, y botón + para agregar.
2. Pantalla de selección de tipo (`app/select-product.tsx`) para elegir entre ventanas o puertas, y luego el tipo específico.
3. Pantalla de agregar producto (`app/add-product.tsx`) con campos dinámicos según el tipo seleccionado.
4. Pantalla de editar producto (`app/edit-product.tsx`) para modificar dimensiones.
5. Confirmación de cotización y generación de PDF (pendiente).

## Cómo agregar nuevos tipos de productos
Todos los tipos de productos se definen en `config/productTypes.ts`. Para agregar un nuevo tipo:
1. Abre `config/productTypes.ts`.
2. Agrega un objeto `ProductTypeConfig` a `WINDOW_TYPES` (ventanas) o `DOOR_TYPES` (puertas).
3. Define: `id`, `name`, `image`, `description`, `inputs` (campos dinámicos), y `calculatePrice` (función opcional).
4. Los campos dinámicos se renderizarán automáticamente en la pantalla de agregar producto.
5. Cada tipo puede tener su propia lógica de cálculo de precio mediante la función `calculatePrice`.

Ejemplo de un nuevo tipo de ventana fijo:
```typescript
{
  id: 'fijo-especial',
  category: 'ventana',
  name: 'Fijo Especial',
  image: 'fijo-especial.png',
  description: 'Ventana fija con características especiales',
  inputs: [
    { id: 'material', label: 'Material', type: 'select', required: true, options: [...] },
    { id: 'acabado', label: 'Acabado', type: 'select', required: true, options: [...] },
  ],
  calculatePrice: (data) => { /* lógica de cálculo */ },
}
```

## Recomendaciones para el agente
- Construir pantallas simples y claras con componentes reutilizables.
- Usar `expo-router` para navegación de pantallas.
- Mantener el estado de la cotización local en la aplicación.
- Priorizar la experiencia de usuario: formularios fáciles, datos visibles y resumen claro.
- No agregar dependencias adicionales sin necesidad; aprovechar React Native + Expo.
- Todos los estilos de la aplicación se deben obtener del archivo `theme.ts` para mantener consistencia.

## Notas específicas
- Cuando se creen nuevas pantallas, colocarlas bajo `app/` con nombres claros como `app/select-product.tsx`, `app/measurements.tsx`, `app/quote.tsx` y `app/confirm.tsx`.
- El PDF puede ser generado con librerías de Expo/React Native o simulando el flujo si no se integra aún.
- En caso de cambio estructural, documentar brevemente la nueva ruta en el comentario del código.
