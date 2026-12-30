# AGENTS.md

## Proyecto
Webapp (Vite + React 19 + TypeScript, sin router ni backend) para cotizar ventanas y puertas de aluminio. Se publica como sitio estático en GitHub Pages o Vercel.

## Comandos
- `npm run dev`: servidor de desarrollo
- `npm test`: pruebas del motor de precios (vitest). Córrelas después de tocar cualquier archivo en `src/pricing` o `src/assets`.
- `npm run build`: typecheck y build a `dist/`

## Reglas
- Todo cálculo de precio vive en `src/pricing`. La UI no calcula nada.
- Los perfiles en `series/*.ts` se indican con la **clave** del proveedor (número) de `precios_aluminio.json`; un texto significa "sin clave todavía" y sale sin precio. Ese JSON se genera con `npm run precios -- lista.xlsx` (`scripts/importar-precios.mjs`); no se edita a mano.
- Los aditamentos y vidrios se buscan por `nombre` exacto en sus JSON. Una pieza nueva se agrega con precio `1` (= pendiente).
- Una serie nueva va en un archivo `series/serieXXXX.ts` y se agrega a `SERIES` en `catalog.ts`. Las fórmulas genéricas están en `formulas.ts` y se parametrizan con perfiles, descuentos (cm) y herrajes.
- Los descuentos de corte viven solo en `descuentos.ts`. `Desglose.perfil` recibe piezas (uso, largo, cantidad, ángulo): de ahí salen el precio y el plan de cortes (`cortes.ts`).
- Medidas internas en cm; el vidrio y la tela se cobran por m²; los perfiles, proporcionalmente a la tira (`medida`).
- El flujo de UI es Serie → Tipo → Formulario. Los inputs de cada tipo se declaran en su config y se renderizan solos (`select`, `stepper`, `toggle`) `modulos` para la ventana compuesta, `tableros` para la puerta especial y `lateral` para la puerta bandera. Un input puede ocultarse con `visible`.
- Puertas tradicionales (`puertaTradicional` en `formulas.ts`): hoja por tableros de vidrio o duela. Puerta bandera (`bandera.ts`): puerta + fijo o corrediza de cualquier serie al lado.
- Ventana compuesta (`compuesta.ts`): módulos de la misma serie encimados de abajo hacia arriba; cada uno se calcula completo con su tipo. La serie decide si lleva moldura unión (3": 10266, natural).
- Sin dependencias nuevas salvo que sea necesario.
