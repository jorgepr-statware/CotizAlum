# AGENTS.md

## Proyecto
Webapp (Vite + React 19 + TypeScript, sin router ni backend) para cotizar ventanas y puertas de aluminio. Se publica como sitio estático en GitHub Pages o Vercel.

## Comandos
- `npm run dev`: servidor de desarrollo
- `npm test`: pruebas del motor de precios (vitest). Córrelas después de tocar cualquier archivo en `src/pricing` o `src/assets`.
- `npm run build`: typecheck y build a `dist/`

## Reglas
- Todo cálculo de precio vive en `src/pricing`. La UI no calcula nada.
- Los nombres de perfil/aditamento en `series/*.ts` deben coincidir **exactamente** con `nombre` en los JSON de `src/assets`. Una pieza nueva se agrega al JSON con precio `1` (= pendiente).
- Una serie nueva va en un archivo `series/serieXXXX.ts` y se agrega a `SERIES` en `catalog.ts`. Las fórmulas genéricas están en `formulas.ts` y se parametrizan con perfiles, descuentos (cm) y herrajes.
- Los descuentos de corte viven solo en `descuentos.ts`. `Desglose.perfil` recibe piezas (uso, largo, cantidad, ángulo): de ahí salen el precio y el plan de cortes (`cortes.ts`).
- Medidas internas en cm; el vidrio y la tela se cobran por m²; los perfiles, proporcionalmente a la tira (`medida`).
- El flujo de UI es Serie → Tipo → Formulario. Los inputs de cada tipo se declaran en su config y se renderizan solos (`select`, `stepper`, `toggle`).
- Sin dependencias nuevas salvo que sea necesario.
