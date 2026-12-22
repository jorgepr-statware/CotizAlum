import { describe, expect, it } from 'vitest';
import { SERIES, calcularPrecio, getTipo } from './catalog';
import { PERFILES, findAditamento, findPerfil, getColores } from './prices';
import { describirCorrediza, ordenHojas, ordenesPosibles } from './formulas';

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
  const r = calcularPrecio(getTipo('4000-corrediza')!, { ...base, hojasFijas: 1, hojasMoviles: 1, mosquiteros: 0 });
  const pTira = (clave: number) => findPerfil(clave)!.precios.negro / 610;

  it('sin mosquitero: marco de riel doble 2314, perímetro 440 cm', () => {
    expect(linea(r, '2314 MARCO PERIMETRAL DOBLE')!.importe).toBeCloseTo(pTira(2314) * 440, 2);
    expect(linea(r, '2346 MARCO PERIMETRAL TRIPLE 101.6mm')).toBeUndefined();
  });
  it('hojas Indalum: 4 de (120+0.2)/2 y 4 de 100−6.2', () => {
    expect(linea(r, '2297 HOJA PERIMETRAL REDONDA')!.cantidad).toBeCloseTo(4 * 60.1 + 4 * 93.8, 2);
  });
  it('traslape = 2 alturas de (100 − 6.5)', () => {
    expect(linea(r, '2276 ADAPTADOR TRASLAPE REDONDO')!.cantidad).toBeCloseTo(187, 2);
  });
  it('vidrio Indalum: 2 de (120−20.6)/2 × (100−16.6)', () => {
    expect(linea(r, 'Vidrio CLARO 6 mm')!.cantidad).toBeCloseTo((2 * 49.7 * 83.4) / 10000, 2);
  });
  it('con mosquitero: riel triple 2346 y un mosquitero del tamaño de la hoja', () => {
    const m = calcularPrecio(getTipo('4000-corrediza')!, { ...base, hojasFijas: 1, hojasMoviles: 1, mosquiteros: 1 });
    expect(linea(m, '2346 MARCO PERIMETRAL TRIPLE 101.6mm')!.cantidad).toBeCloseTo(440, 2);
    expect(linea(m, '2314 MARCO PERIMETRAL DOBLE')).toBeUndefined();
    expect(linea(m, '2199 MOSQUITERO CORREDIZO VETANA')!.cantidad).toBeCloseTo(2 * 60.1 + 2 * 93.8, 2);
  });
  it('las cotizaciones viejas con mosquitero: true cuentan como 1', () => {
    const m = calcularPrecio(getTipo('4000-corrediza')!, { ...base, hojasFijas: 1, hojasMoviles: 1, mosquitero: true });
    expect(linea(m, 'Unero')!.cantidad).toBe(1);
    expect(linea(m, '2346 MARCO PERIMETRAL TRIPLE 101.6mm')).toBeDefined();
  });
  it('1 jaladera, 2 carretillas, sin adaptador riel', () => {
    expect(linea(r, 'Jaladera de Embutir')!.cantidad).toBe(1);
    expect(linea(r, 'Carretilla')!.cantidad).toBe(2);
    expect(linea(r, '2361 ADAPTADOR RIEL TRIPLE')).toBeUndefined();
  });
});

describe('OXXO', () => {
  const r = calcularPrecio(getTipo('4000-oxxo')!, { ...base, width: 240, hojasFijas: 2, hojasMoviles: 2, mosquiteros: 1 });
  it('traslape = 4 alturas y 1 adaptador OXXO', () => {
    expect(linea(r, '2276 ADAPTADOR TRASLAPE REDONDO')!.cantidad).toBeCloseTo(93.5 * 4, 2);
    expect(linea(r, '2292 CERCO OXXO REDONDO')!.cantidad).toBeCloseTo(93.5, 2);
  });
  it('1 mosquitero (lo normal), 1 uñero, 2 jaladeras, riel triple', () => {
    expect(linea(r, 'Unero')!.cantidad).toBe(1);
    expect(linea(r, 'Jaladera de Embutir')!.cantidad).toBe(2);
    expect(linea(r, '2346 MARCO PERIMETRAL TRIPLE 101.6mm')).toBeDefined();
  });
  it('no más mosquiteros que hojas móviles', () => {
    const e = calcularPrecio(getTipo('4000-oxxo')!, { ...base, width: 240, hojasFijas: 2, hojasMoviles: 2, mosquiteros: 3 });
    expect(e.errores).toContain('No puede haber más mosquiteros que hojas móviles.');
  });
  it('requiere 2 móviles', () => {
    const e = calcularPrecio(getTipo('4000-oxxo')!, { ...base, hojasFijas: 2, hojasMoviles: 1 });
    expect(e.errores.length).toBeGreaterThan(0);
    expect(e.total).toBe(0);
  });
});

describe('orden de las hojas', () => {
  const t = () => getTipo('4000-corrediza')!;
  const traslape = (d: Record<string, unknown>) => linea(calcularPrecio(t(), { ...base, width: 240, ...d }), '2276 ADAPTADOR TRASLAPE REDONDO')!.piezas![0].cantidad;
  it('por defecto: XO, XOX, OXO', () => {
    expect(describirCorrediza(false)({ width: 1, height: 1, hojasFijas: 1, hojasMoviles: 1 })).toBe('XO');
    expect(describirCorrediza(false)({ width: 1, height: 1, hojasFijas: 1, hojasMoviles: 2 })).toBe('XOX');
    expect(describirCorrediza(false)({ width: 1, height: 1, hojasFijas: 2, hojasMoviles: 1 })).toBe('OXO');
  });
  it('se puede elegir XXO u OOX', () => {
    expect(ordenesPosibles(1, 2)).toEqual(['XOX', 'OXX', 'XXO']);
    expect(describirCorrediza(false)({ width: 1, height: 1, hojasFijas: 1, hojasMoviles: 2, orden: 'XXO' })).toBe('XXO');
  });
  it('un orden que ya no corresponde a las hojas se ignora', () => {
    expect(ordenHojas({ width: 1, height: 1, hojasFijas: 2, hojasMoviles: 1, orden: 'XXO' }, false)).toBe('OXO');
  });
  it('entre dos fijas juntas no hay traslape', () => {
    expect(traslape({ hojasFijas: 2, hojasMoviles: 1, orden: 'OXO' })).toBe(4);
    expect(traslape({ hojasFijas: 2, hojasMoviles: 1, orden: 'OOX' })).toBe(2);
    expect(traslape({ hojasFijas: 1, hojasMoviles: 2, orden: 'XXO' })).toBe(4);
  });
});

describe('adaptador riel', () => {
  const riel = (fijas: number, moviles: number) =>
    linea(calcularPrecio(getTipo('4000-corrediza')!, { ...base, width: 240, hojasFijas: fijas, hojasMoviles: moviles }), '2361 ADAPTADOR RIEL TRIPLE');
  it('XOX y OXO no lo llevan', () => {
    expect(riel(1, 2)).toBeUndefined();
    expect(riel(2, 1)).toBeUndefined();
  });
  it('con 3 hojas móviles sí: arriba y abajo', () => {
    expect(riel(0, 3)!.cantidad).toBeCloseTo(480, 2);
  });
});

describe('Serie 2500', () => {
  it('ya no tiene OXXO', () => {
    expect(getTipo('2500-oxxo')).toBeUndefined();
  });
  it('corrediza: riel doble 1695 sin mosquitero, riel triple 1694 con mosquitero', () => {
    const sin = calcularPrecio(getTipo('2500-corrediza')!, { ...base, hojasFijas: 1, hojasMoviles: 1 });
    const con = calcularPrecio(getTipo('2500-corrediza')!, { ...base, hojasFijas: 1, hojasMoviles: 1, mosquiteros: 1 });
    expect(sin.lineas.some((l) => l.concepto.startsWith('1695 '))).toBe(true);
    expect(con.lineas.some((l) => l.concepto.startsWith('1694 '))).toBe(true);
    expect(con.lineas.some((l) => l.concepto.startsWith('1695 '))).toBe(false);
  });
  it('abatible de una hoja con descuentos Indalum', () => {
    const r = calcularPrecio(getTipo('2500-abatible')!, { ...base, hojas: 2, apertura: 'exterior' });
    expect(Number.isFinite(r.total)).toBe(true);
    // hoja = 2·((120−4.2)+(100−4.2)); junquillo = 2·((120−11.4)+(100−11.4)); hojas: 2 se ignora
    expect(linea(r, '1678 HOJA VENTANA APERT EXT')!.cantidad).toBeCloseTo(2 * (115.8 + 95.8), 2);
    expect(linea(r, '1668 JUNQUILLO REDODNDO')!.cantidad).toBeCloseTo(2 * (108.6 + 88.6), 2);
    expect(linea(r, 'Vidrio CLARO 6 mm')!.cantidad).toBeCloseTo((107.3 * 87.3) / 10000, 2);
  });
  it('puerta abatible como la tabla Indalum: travesaño 1682, 2 vidrios, junquillo a 90°', () => {
    const r = calcularPrecio(getTipo('2500-puerta-abatible')!, { ...base, width: 90, height: 210 });
    const l = (c: string) => r.lineas.find((x) => x.concepto.startsWith(c))!;
    expect(l('1682 ').piezas).toEqual([{ uso: 'Travesaño', largo: 90 - 18.9, cantidad: 1, corte: '90' }]);
    expect(l('1692 ').piezas![0]).toMatchObject({ largo: 90 - 18.9, corte: '90' });
    expect(l('1683 ').piezas).toEqual([
      { uso: 'Hoja superior', largo: 90 - 7.5, cantidad: 1, corte: '45' },
      { uso: 'Hoja vertical', largo: 210 - 4.7, cantidad: 2, corte: '45-90' },
    ]);
    expect(l('1684 ').piezas!.every((p) => p.corte === '90' && p.cantidad === 4)).toBe(true);
    expect(l('1684 ').piezas![1].largo).toBeCloseTo((210 - 26.2) / 2, 6);
    expect(linea(r, 'Vidrio CLARO 6 mm')!.cantidad).toBeCloseTo((2 * 70.6 * ((210 - 27.2) / 2)) / 10000, 2);
  });
});

describe('fijo 4000', () => {
  it('fondo doble: 12009 + junquillo 12012; triple: 12013 + junquillo 12010', () => {
    const t = getTipo('4000-fijo')!;
    const c = (fondo: string) => calcularPrecio(t, { ...base, fondo }).lineas.filter((l) => l.tipo === 'perfil').map((l) => l.concepto.split(' ')[0]);
    expect(c('doble')).toEqual(['12009', '12012']);
    expect(c('triple')).toEqual(['12013', '12010']);
  });
});

describe('validaciones', () => {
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
    const r = calcularPrecio(getTipo('2500-corrediza')!, { ...base, width: 240, hojasFijas: 0, hojasMoviles: 3 });
    const l = r.lineas.find((x) => x.concepto.startsWith('Adaptador riel 2500'))!;
    expect(l.estado).toBe('no-encontrado');
    expect(l.importe).toBe(0);
  });

});
