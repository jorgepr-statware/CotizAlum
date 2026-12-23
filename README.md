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

## Precios de venta e impresión

La cotización calcula el **costo** de cada ventana. **Precios e impresión** convierte ese costo en precio de venta:

- **Utilidad general:** un % sobre el costo para toda la obra.
- **Por ventana:** cada una puede usar la general, un % propio (que sigue al costo; negativo = descuento) o un precio fijo, que no cambia con la utilidad ni con el costo.
- **Folio y vigencia:** el folio es consecutivo (COT-2026-001…) y se puede editar. La vigencia es de 15 días por defecto.
- **Extra oculto** (mano de obra, operación…): un monto que se reparte por pieza entre las ventanas sin precio fijo y se suma después de la utilidad. En el PDF no aparece por separado, va dentro del precio unitario.
- **Descuento a la obra:** en % o en $, sobre el subtotal y antes del IVA. Sale en el PDF como "Descuento especial".
- **IVA:** 16%, se puede quitar.
- **Final de la cotización:** las condiciones y la firma se editan ahí mismo.

La página también muestra, solo como información, el **costo comprando tiras enteras**: los perfiles según la lista de compra del plan de cortes, en vez de por centímetro usado, con la merma y el valor de los sobrantes de inventario. Ese mismo cálculo sale en **Desglose y cortes**.

**Imprimir / PDF** da la hoja con logo, marca de agua, dibujo de cada ventana, totales con letra y condiciones. Los datos de contacto están en `EMPRESA`, en `src/components/HojaCotizacion.tsx`.

## Obras, desglose y cortes

Una obra es una cotización con nombre. Ponle nombre en **Obra** y usa **Guardar obra**; quedan en **Obras**.

**Desglose y cortes** (en la cotización o en cada obra guardada) tiene dos pestañas. Ambas usan solo las ventanas marcadas y se pueden imprimir o guardar como PDF:

- **Desglose**: suma de perfiles, vidrio y aditamentos con los precios actuales.
- **Cortes de perfiles**: cuántas tiras comprar y cómo cortar cada una con la menor merma. Se eligen los largos de tira (6.10 m, 4.60 m u otros), el disco, el despunte, el retazo útil mínimo y los sobrantes disponibles. Todo se guarda con la obra.

Las medidas de corte salen de los descuentos de `src/pricing/descuentos.ts`. Cambiarlos también cambia el precio.

## Precios (`src/assets/`)

| Archivo | Contenido |
|---|---|
| `precios_aluminio.json` | Lista completa del proveedor: precio de la **tira completa** por clave y color, y su largo (`medida`, cm). **No se edita a mano**: se genera desde el Excel (ver abajo). |
| `precios_vidrio.json` | Precio por m² según tipo y grosor (mm). |
| `precios_aditamentos.json` | Precio por pieza. Felpa y vinil van por metro y la tela mosquitera por m². |

### Actualizar los precios de perfiles

1. Guarda el Excel del proveedor (formato de Grupo Dialuc: columnas CLAVE, DESCRIPCIÓN, LONG y una por color).
2. Corre `npm run precios -- "ruta/a/la lista.xlsx"`. Muestra cuántos precios suben y bajan, y qué claves aparecieron o desaparecieron.
3. Corre `npm test`: falla si una clave que usa el cotizador ya no viene en la lista.

Las series (`src/pricing/series/*.ts`) apuntan a la **clave** del proveedor, no al nombre. Las columnas de color se traducen en `COLORES`, al inicio de `scripts/importar-precios.mjs`; ahí se agrega un color nuevo.

En vidrio y aditamentos, un precio igual a `1` significa "pendiente". Cuando actualices los precios, vuelve a publicar la app y usa **Recalcular precios** en las cotizaciones que ya tenías abiertas.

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
