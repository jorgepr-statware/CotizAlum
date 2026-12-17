# CotizAlum

Cotizador web de ventanas y puertas de aluminio y vidrio. Hecho con Vite, React y TypeScript. No necesita servidor: las cotizaciones se guardan en el navegador.

## Uso local

```bash
npm install
npm run dev       # http://localhost:5173
npm test          # pruebas del motor de precios
npm run build     # genera dist/
```

## Flujo

**Cotización → 1. Serie → 2. Tipo → 3. Medidas y opciones**

Mientras capturas, el formulario muestra el precio unitario y su desglose: cada perfil, el vidrio y cada aditamento con su cantidad e importe. Las piezas con precio **1** salen como *precio pendiente*. Las que no existen en los JSON salen como *falta*.

## Obras, desglose y cortes

Una obra es una cotización con nombre. Ponle nombre en **Obra** y usa **Guardar obra**; quedan en **Obras**.

**Desglose y cortes** (en la cotización o en cada obra guardada) tiene dos pestañas. Ambas usan solo las ventanas marcadas y se pueden imprimir o guardar como PDF:

- **Desglose**: suma de perfiles, vidrio y aditamentos con los precios actuales.
- **Cortes de perfiles**: cuántas tiras comprar y cómo cortar cada una con la menor merma. Se eligen los largos de tira (6.10 m, 4.60 m u otros), el disco, el despunte, el retazo útil mínimo y los sobrantes disponibles. Todo se guarda con la obra.

Las medidas de corte salen de los descuentos de `src/pricing/descuentos.ts`. Cambiarlos también cambia el precio.

## Precios (`src/assets/`)

| Archivo | Contenido |
|---|---|
| `precios_aluminio.json` | Precio de la **tira completa** (`medida`, normalmente 610 cm) por color. Las columnas de color se leen automáticamente: si agregas una columna nueva (ej. `"champagne"`), aparece como opción de color. |
| `precios_vidrio.json` | Precio por m² según tipo y grosor (mm). |
| `precios_aditamentos.json` | Precio por pieza. Felpa y vinil van por metro y la tela mosquitera por m². |

Un precio igual a `1` significa "pendiente". Cuando actualices los precios, vuelve a publicar la app y usa **Recalcular precios** en las cotizaciones que ya tenías abiertas.

## Estructura

```
src/
  assets/              JSON de precios
  pricing/
    catalog.ts         lista de series, cálculo y nombre del producto
    formulas.ts        despiece: corrediza/OXXO, fijo, batiente (abatible, proyección, puerta)
    series/serie4000.ts  perfiles, descuentos y tipos de la Serie 4000
    series/serie2500.ts  perfiles, descuentos y tipos de la Serie 2500
    descuentos.ts      descuentos de corte (cm), en un solo lugar
    obra.ts            desglose de varias ventanas y lista de piezas
    cortes.ts          plan de cortes en tiras y sobrantes
    breakdown.ts       desglose y detección de precios pendientes o faltantes
    prices.ts          lectura de los JSON
    *.test.ts          pruebas
  components/          pantallas (selección, formulario, cotización, impresión)
  state/               cotización actual y guardadas (localStorage)
```

### Agregar una serie nueva

1. Copia `src/pricing/series/serie2500.ts` como `serieXXXX.ts`. Cambia los nombres de perfil y los tipos, y agrega sus descuentos en `descuentos.ts`.
2. Agrega esos perfiles a `precios_aluminio.json`, con precio 1 si todavía no lo tienes.
3. Agrega la serie al arreglo `SERIES` en `src/pricing/catalog.ts`.

## Publicar

- **Vercel**: importa el repositorio en vercel.com. Detecta Vite solo (también está `vercel.json`).
- **GitHub Pages**: mueve `deploy/github-pages.yml` a `.github/workflows/deploy.yml`. Luego ve a *Settings → Pages → Source* y elige **GitHub Actions**. Desde ahí, cada push a `main` corre las pruebas y publica.

El build usa rutas relativas (`base: './'`), así que funciona igual en la raíz de un dominio y en `usuario.github.io/CotizAlum/`.

## PDF

En la cotización, **Imprimir / PDF** abre el diálogo de impresión del navegador. Ahí puedes elegir "Guardar como PDF". La hoja impresa trae fecha, cliente, productos, medidas, cantidades, precios y total.
