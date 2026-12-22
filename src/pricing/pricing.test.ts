import { describe, expect, it } from 'vitest';
import { SERIES, calcularPrecio, getTipo } from './catalog';
import { PERFILES, findAditamento, findPerfil, getColores } from './prices';

const base = { width: 120, height: 100, color: 'negro', vidrio: 'CLARO', grosor: '6' };

const linea = (r: ReturnType<typeof calcularPrecio>, concepto: string) =>
  r.lineas.find((l) => l.concepto.toLowerCase() === concepto.toLowerCase());

describe('catálogo', () => {
  it('todos los perfiles y aditamentos usados existen en los JSON', () => {
    for (const serie of SERIES) {
      for (const tipo of serie.tipos) {
        const datos = { ...base, hojasFijas: 2, hojasMoviles: 2, hojas: 2, mosquitero: true, apertura: 'interior' };
        const r = calcularPrecio(tipo, datos);
        expect(r.errores, tipo.id).toEqual([]);
        // Solo pueden faltar los perfiles que la serie declara sin clave (texto), nunca una clave
        const faltantes = r.lineas.filter((l) => l.estado === 'no-encontrado' && !/no viene en la lista/.test(l.concepto)).map((l) => l.concepto);
        expect(faltantes, tipo.id).toEqual([]);
        expect(Number.isFinite(r.total), tipo.id).toBe(true);
        expect(r.total, tipo.id).toBeGreaterThan(0);
      }
    }
  });

  it('lee los colores del JSON, sin satinado', () => {
    const colores = getColores().map((c) => c.value);
    expect(colores).toEqual(['negro', 'negro_pintura', 'gris', 'blanco', 'natural', 'madera', 'madera_tex']);
  });

  it('cada perfil de la lista trae precio en todos los colores', () => {
    const colores = getColores().map((c) => c.value);
    for (const p of PERFILES) for (const c of colores) expect(p.precios[c], `${p.clave} ${c}`).toBeGreaterThan(1);
  });

  it('precio de la lista del proveedor (clave 2346, negro y gris Europa)', () => {
    expect(findPerfil(2346)!.precios.negro).toBe(1611.8);
    expect(findPerfil(2346)!.precios.gris).toBe(1742.7);
    expect(findPerfil(2346)!.medida).toBe(610);
  });
});

describe('Serie 4000 corrediza XO 120x100 negro, claro 6mm', () => {
  const r = calcularPrecio(getTipo('4000-corrediza')!, { ...base, hojasFijas: 1, hojasMoviles: 1, mosquitero: false });
  const pTira = (clave: number) => findPerfil(clave)!.precios.negro / 610;

  it('marco = perímetro 440 cm', () => {
    expect(linea(r, '2346 MARCO PERIMETRAL TRIPLE 101.6mm')!.importe).toBeCloseTo(pTira(2346) * 440, 2);
  });
  it('hojas = 2 × 2·(60 + 100 − 6.2)', () => {
    expect(linea(r, '2297 HOJA PERIMETRAL REDONDA')!.cantidad).toBeCloseTo(615.2, 2);
  });
  it('traslape = 2 alturas de (100 − 6.5)', () => {
    expect(linea(r, '2276 ADAPTADOR TRASLAPE REDONDO')!.cantidad).toBeCloseTo(187, 2);
  });
  it('vidrio por hoja (60−5)·(100−5)·2 = 1.045 m²', () => {
    expect(linea(r, 'Vidrio CLARO 6 mm')!.importe).toBeCloseTo(418, 2);
  });
  it('1 jaladera, 2 carretillas, sin adaptador riel', () => {
    expect(linea(r, 'Jaladera de Embutir')!.cantidad).toBe(1);
    expect(linea(r, 'Carretilla')!.cantidad).toBe(2);
    expect(linea(r, '2361 ADAPTADOR RIEL TRIPLE')).toBeUndefined();
  });
});

describe('OXXO', () => {
  const r = calcularPrecio(getTipo('4000-oxxo')!, { ...base, width: 240, hojasFijas: 2, hojasMoviles: 2, mosquitero: true });
  it('traslape = 4 alturas y 1 adaptador OXXO', () => {
    expect(linea(r, '2276 ADAPTADOR TRASLAPE REDONDO')!.cantidad).toBeCloseTo(93.5 * 4, 2);
    expect(linea(r, '2292 CERCO OXXO REDONDO')!.cantidad).toBeCloseTo(93.5, 2);
  });
  it('2 mosquiteros, 2 uñeros, 2 jaladeras', () => {
    expect(linea(r, 'Unero')!.cantidad).toBe(2);
    expect(linea(r, 'Jaladera de Embutir')!.cantidad).toBe(2);
  });
  it('requiere 2 móviles', () => {
    const e = calcularPrecio(getTipo('4000-oxxo')!, { ...base, hojasFijas: 2, hojasMoviles: 1 });
    expect(e.errores.length).toBeGreaterThan(0);
    expect(e.total).toBe(0);
  });
});

describe('validaciones', () => {
  it('abatible ya no da NaN', () => {
    const r = calcularPrecio(getTipo('2500-abatible')!, { ...base, hojas: 1, apertura: 'exterior' });
    expect(Number.isFinite(r.total)).toBe(true);
    // junquillo = 2·((120−15)+(100−15))
    expect(linea(r, '1668 JUNQUILLO REDODNDO')!.cantidad).toBeCloseTo(380, 2);
  });
  it('sin vidrio marca error', () => {
    const r = calcularPrecio(getTipo('4000-fijo')!, { width: 100, height: 100, color: 'negro' });
    expect(r.errores).toContain('Selecciona el tipo de vidrio.');
  });
  it('marca precios pendientes (=1)', () => {
    const r = calcularPrecio(getTipo('2500-abatible')!, { ...base, hojas: 1, apertura: 'exterior' });
    expect(r.lineas.some((l) => l.estado === 'pendiente')).toBe(true);
    expect(findAditamento('Bisagra')!.precio).toBe(1);
  });
  it('un perfil sin clave sale sin precio, con aviso', () => {
    const r = calcularPrecio(getTipo('2500-oxxo')!, { ...base, width: 240, hojasFijas: 2, hojasMoviles: 2 });
    const l = r.lineas.find((x) => x.concepto.startsWith('Adaptador OXXO 2500'))!;
    expect(l.estado).toBe('no-encontrado');
    expect(l.importe).toBe(0);
  });
});
