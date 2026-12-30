import { describe, expect, it } from 'vitest';
import { calcularVenta, enteroALetras, formatoFolio, importeConLetra, precioVenta, ventaInicial } from './venta';

describe('precio de venta', () => {
  it('utilidad general sobre el costo', () => {
    expect(precioVenta(1000, undefined, 30)).toBe(1300);
    expect(precioVenta(1000, { modo: 'general' }, 30)).toBe(1300);
  });
  it('% propio sigue al costo y no a la general', () => {
    expect(precioVenta(1000, { modo: 'porcentaje', valor: 10 }, 30)).toBe(1100);
    expect(precioVenta(2000, { modo: 'porcentaje', valor: 10 }, 30)).toBe(2200);
  });
  it('precio fijo no cambia con costo ni utilidad', () => {
    expect(precioVenta(1000, { modo: 'fijo', precio: 1234.5 }, 30)).toBe(1234.5);
    expect(precioVenta(5000, { modo: 'fijo', precio: 1234.5 }, 80)).toBe(1234.5);
  });
  it('descuento: % negativo, nunca menor a 0', () => {
    expect(precioVenta(1000, { modo: 'porcentaje', valor: -15 }, 30)).toBe(850);
    expect(precioVenta(1000, { modo: 'porcentaje', valor: -150 }, 30)).toBe(0);
  });
  it('sin redondeo: centavos', () => {
    expect(precioVenta(1234.567, undefined, 0)).toBe(1234.57);
  });
  it('valores inválidos no dan NaN', () => {
    expect(precioVenta(1000, { modo: 'porcentaje', valor: NaN }, 30)).toBe(1000);
    expect(precioVenta(1000, undefined, NaN)).toBe(1000);
  });
});

describe('totales', () => {
  const items = [
    { id: 'a', precioUnitario: 1000, cantidad: 3 },
    { id: 'b', precioUnitario: 500, cantidad: 2 },
  ];
  it('subtotal, IVA 16% y total', () => {
    const t = calcularVenta(items, { ...ventaInicial(), utilidad: 25 });
    expect(t.costo).toBe(4000);
    expect(t.subtotal).toBe(5000);
    expect(t.iva).toBe(800);
    expect(t.total).toBe(5800);
    expect(t.utilidadReal).toBeCloseTo(25, 6);
  });
  it('sin IVA', () => {
    const t = calcularVenta(items, { ...ventaInicial(), utilidad: 25, iva: false });
    expect(t.iva).toBe(0);
    expect(t.total).toBe(5000);
  });
  it('mezcla de general y fijo', () => {
    const t = calcularVenta(items, { ...ventaInicial(), utilidad: 20, ajustes: { b: { modo: 'fijo', precio: 700 } } });
    expect(t.lineas.map((l) => l.unitario)).toEqual([1200, 700]);
    expect(t.subtotal).toBe(5000);
    expect(t.lineas[1].utilidadReal).toBeCloseTo(40, 6);
  });
});

describe('extra oculto y descuento', () => {
  const items = [
    { id: 'a', precioUnitario: 1000, cantidad: 6 },
    { id: 'b', precioUnitario: 500, cantidad: 4 },
    { id: 'c', precioUnitario: 800, cantidad: 2 },
  ];
  it('se reparte por pieza entre las que no tienen precio fijo y se suma al costo antes de la utilidad', () => {
    const t = calcularVenta(items, { ...ventaInicial(), utilidad: 30, extra: 10000, ajustes: { c: { modo: 'fijo', precio: 900 } } });
    expect(t.piezasConExtra).toBe(10);
    expect(t.lineas.map((l) => l.unitario)).toEqual([(1000 + 1000) * 1.3, (500 + 1000) * 1.3, 900]);
    expect(t.extra).toBe(10000);
    expect(t.subtotal).toBe(6 * 2600 + 4 * 1950 + 2 * 900);
    // la utilidad es sobre costo + extra
    expect(t.lineas[0].utilidadReal).toBeCloseTo(30, 6);
  });
  it('el % propio también recibe extra antes de su %', () => {
    const t = calcularVenta(items, { ...ventaInicial(), extra: 1200, ajustes: { b: { modo: 'porcentaje', valor: 10 } } });
    expect(t.lineas[1].unitario).toBe(660);
  });
  it('si todo tiene precio fijo, no se reparte', () => {
    const fijos = Object.fromEntries(items.map((i) => [i.id, { modo: 'fijo' as const, precio: 100 }]));
    const t = calcularVenta(items, { ...ventaInicial(), extra: 5000, ajustes: fijos });
    expect(t.extra).toBe(0);
    expect(t.subtotal).toBe(1200);
  });
  it('descuento en % y en monto, antes del IVA', () => {
    const pct = calcularVenta(items, { ...ventaInicial(), descuento: { modo: 'porcentaje', valor: 10 } });
    expect(pct.subtotal).toBe(9600);
    expect(pct.descuento).toBe(960);
    expect(pct.iva).toBe(r(8640 * 0.16));
    expect(pct.total).toBe(r(8640 * 1.16));
    const monto = calcularVenta(items, { ...ventaInicial(), descuento: { modo: 'monto', valor: 600 } });
    expect(monto.baseIva).toBe(9000);
    expect(monto.total).toBe(10440);
  });
  it('el descuento no pasa del subtotal ni es negativo', () => {
    expect(calcularVenta(items, { ...ventaInicial(), descuento: { modo: 'monto', valor: 99999 } }).total).toBe(0);
    expect(calcularVenta(items, { ...ventaInicial(), descuento: { modo: 'porcentaje', valor: -5 } }).descuento).toBe(0);
  });
  it('utilidad de la obra descuenta costo, extra y descuento', () => {
    const t = calcularVenta(items, { ...ventaInicial(), utilidad: 50, extra: 1000, descuento: { modo: 'monto', valor: 400 } });
    expect(t.utilidad).toBe((9600 + 1000) * 1.5 - 400 - 9600 - 1000);
  });
});

const r = (n: number) => Math.round(n * 100) / 100;

describe('cantidad con letra', () => {
  it.each([
    [0, 'cero'],
    [1, 'un'],
    [15, 'quince'],
    [21, 'veintiún'],
    [100, 'cien'],
    [101, 'ciento un'],
    [1000, 'mil'],
    [21000, 'veintiún mil'],
    [100000, 'cien mil'],
    [1000000, 'un millón'],
    [2500000, 'dos millones quinientos mil'],
    [31831, 'treinta y un mil ochocientos treinta y un'],
  ])('%i', (n, texto) => expect(enteroALetras(n)).toBe(texto));

  it('el total del PDF de ejemplo', () => {
    expect(importeConLetra(11100387.13)).toBe('ONCE MILLONES CIEN MIL TRESCIENTOS OCHENTA Y SIETE PESOS 13/100 M.N.');
  });
  it('millones exactos llevan "de"', () => {
    expect(importeConLetra(2000000)).toBe('DOS MILLONES DE PESOS 00/100 M.N.');
    expect(importeConLetra(1)).toBe('UN PESO 00/100 M.N.');
  });
  it('folio', () => expect(formatoFolio(2026, 7)).toBe('COT-2026-007'));
});
