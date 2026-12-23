import { describe, expect, it } from 'vitest';
import { SERIES, calcularPrecio, getTipo, nombreProducto } from './catalog';
import { PERFILES, findAditamento, findPerfil, getColores } from './prices';
import { carrilesCorrediza, describirCorrediza, ordenHojas, ordenesPosibles } from './formulas';

const base = { width: 120, height: 100, color: 'negro', vidrio: 'CLARO', grosor: '6' };

const linea = (r: ReturnType<typeof calcularPrecio>, concepto: string) =>
  r.lineas.find((l) => l.concepto.toLowerCase() === concepto.toLowerCase());

describe('catálogo', () => {
  it('todos los perfiles y aditamentos usados existen en los JSON', () => {
    for (const serie of SERIES) {
      for (const tipo of serie.tipos) {
        const datos = { ...base, hojasFijas: 2, hojasMoviles: 2, orden: 'OXOX', hojas: 2, mosquitero: true, apertura: 'interior' };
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

describe('riel partido', () => {
  const piezas = (tipoId: string, d: Record<string, unknown>, concepto: string) =>
    calcularPrecio(getTipo(tipoId)!, { ...base, ...d }).lineas.find((l) => l.concepto.startsWith(concepto))!.piezas;
  it('7.00 × 2.80: rieles en 2 tramos de 3.50, unión a 90°', () => {
    expect(piezas('4000-corrediza', { width: 700, height: 280, hojasFijas: 1, hojasMoviles: 1 }, '2314 ')).toEqual([
      { uso: 'Marco horizontal (tramo de esquina)', largo: 350, cantidad: 4, corte: '45-90' },
      { uso: 'Marco vertical', largo: 280, cantidad: 2, corte: '45' },
    ]);
  });
  it('OXXO y riel triple también', () => {
    expect(piezas('4000-oxxo', { width: 700, height: 280, hojasFijas: 2, hojasMoviles: 2, mosquiteros: 1 }, '2346 ')![0]).toMatchObject({ largo: 350, cantidad: 4 });
  });
  it('adaptador riel en tramos, con sus verticales', () => {
    expect(piezas('4000-corrediza', { width: 700, height: 280, hojasFijas: 1, hojasMoviles: 3, orden: 'OXXX' }, '2361 ')).toEqual([
      { uso: 'Adaptador riel horizontal (tramo de esquina)', largo: 350, cantidad: 4, corte: '45-90' },
      { uso: 'Adaptador riel vertical', largo: 280, cantidad: 2, corte: '45' },
    ]);
  });
  it('13 m: 3 tramos, el central con los dos cortes a 90°', () => {
    const p = piezas('4000-corrediza', { width: 1300, height: 200, hojasFijas: 1, hojasMoviles: 1 }, '2314 ')!;
    expect(p[0]).toMatchObject({ cantidad: 4, corte: '45-90' });
    expect(p[1]).toMatchObject({ cantidad: 2, corte: '90' });
    expect(p[0].largo).toBeCloseTo(1300 / 3, 6);
  });
  it('6.09 cabe entero; 6.10 ya se parte (1 cm de despunte)', () => {
    expect(piezas('4000-corrediza', { width: 609, height: 200, hojasFijas: 1, hojasMoviles: 1 }, '2314 ')![0].largo).toBe(609);
    expect(piezas('4000-corrediza', { width: 610, height: 200, hojasFijas: 1, hojasMoviles: 1 }, '2314 ')![0].largo).toBe(305);
  });
  it('el precio no cambia: mismos centímetros', () => {
    const r = calcularPrecio(getTipo('4000-corrediza')!, { ...base, width: 700, height: 280, hojasFijas: 1, hojasMoviles: 1 });
    expect(r.lineas.find((l) => l.concepto.startsWith('2314 '))!.cantidad).toBeCloseTo(2 * (700 + 280), 6);
  });
  it('la puerta corrediza no se parte', () => {
    expect(piezas('2500-puerta-corrediza', { width: 700, height: 240, hojasFijas: 1, hojasMoviles: 1 }, '1695 ')![0].largo).toBe(700);
  });
});

describe('carriles y adaptador riel', () => {
  const t = getTipo('4000-corrediza')!;
  const r = (fijas: number, moviles: number, extra: Record<string, unknown> = {}) =>
    calcularPrecio(t, { ...base, width: 300, height: 200, hojasFijas: fijas, hojasMoviles: moviles, ...extra });
  const tiene = (x: ReturnType<typeof r>, clave: string) => x.lineas.some((l) => l.concepto.startsWith(`${clave} `));
  it.each([
    ['XO', false, 2],
    ['XOX', false, 2],
    ['OXO', false, 2],
    ['XX', false, 2],
    ['OXX', false, 3],
    ['XXO', false, 3],
    ['XXX', false, 3],
    ['OXXX', false, 4],
    ['XO', true, 3],
    ['OXX', true, 4],
    ['OXXO', false, 2],
    ['OXXXXO', false, 3],
    ['OXXXXXXO', false, 4],
  ])('%s %s mosquitero → %i carriles', (orden, mosq, n) => {
    expect(carrilesCorrediza(orden as string, (orden as string).startsWith('OXX') && (orden as string).endsWith('XO'), mosq ? 1 : 0)).toBe(n);
  });
  it('XO y XOX: riel doble sin adaptador', () => {
    for (const x of [r(1, 1), r(1, 2)]) {
      expect(tiene(x, '2314')).toBe(true);
      expect(tiene(x, '2361')).toBe(false);
    }
  });
  it('OXX y XXX: riel triple sin adaptador', () => {
    for (const x of [r(1, 2, { orden: 'OXX' }), r(0, 3)]) {
      expect(tiene(x, '2346')).toBe(true);
      expect(tiene(x, '2314')).toBe(false);
      expect(tiene(x, '2361')).toBe(false);
    }
  });
  it('OXX con mosquitero: triple + 1 adaptador en arriba, abajo y lados', () => {
    const x = r(1, 2, { orden: 'OXX', mosquiteros: 1 });
    expect(linea(x, '2361 ADAPTADOR RIEL TRIPLE')!.piezas).toEqual([
      { uso: 'Adaptador riel horizontal', largo: 300, cantidad: 2, corte: '45' },
      { uso: 'Adaptador riel vertical', largo: 200, cantidad: 2, corte: '45' },
    ]);
  });
  it('OXXX: 1 adaptador; OXXX con mosquitero: 2', () => {
    expect(linea(r(1, 3, { orden: 'OXXX' }), '2361 ADAPTADOR RIEL TRIPLE')!.cantidad).toBeCloseTo(1000, 6);
    expect(linea(r(1, 3, { orden: 'OXXX', mosquiteros: 1 }), '2361 ADAPTADOR RIEL TRIPLE')!.cantidad).toBeCloseTo(2000, 6);
  });
  it('OXXXXXXO: riel triple + 1 adaptador; OXXXXO: triple sin adaptador', () => {
    const o = getTipo('4000-oxxo')!;
    const x6 = calcularPrecio(o, { ...base, width: 600, height: 200, hojasFijas: 2, hojasMoviles: 6 });
    expect(x6.errores).toEqual([]);
    expect(tiene(x6, '2346') && tiene(x6, '2361')).toBe(true);
    const x4 = calcularPrecio(o, { ...base, width: 500, height: 200, hojasFijas: 2, hojasMoviles: 4 });
    expect(tiene(x4, '2346') && !tiene(x4, '2361')).toBe(true);
    expect(nombreProducto(o, { ...base, hojasFijas: 2, hojasMoviles: 6 })).toContain('Ventana corrediza OXXXXXXO');
  });
  it('OXXO con móviles impares no se permite', () => {
    expect(calcularPrecio(getTipo('4000-oxxo')!, { ...base, hojasFijas: 2, hojasMoviles: 3 }).errores.length).toBe(1);
  });
});

describe('perfil de puerta y hoja duo (Serie 4000)', () => {
  const d = { ...base, width: 180, height: 220, hojasFijas: 1, hojasMoviles: 1 };
  const claves = (tipoId: string, extra: Record<string, unknown> = {}) =>
    calcularPrecio(getTipo(tipoId)!, { ...d, ...extra }).lineas.filter((l) => l.tipo === 'perfil').map((l) => l.concepto.split(' ')[0]);
  it('ventana: hoja 2297 y traslape 2276; puerta: hoja 2316 y traslape 2344', () => {
    expect(claves('4000-corrediza')).toEqual(['2314', '2297', '2276']);
    expect(claves('4000-puerta-corrediza')).toEqual(['2314', '2316', '2344']);
  });
  it('duo: ventana 2298, puerta 2319', () => {
    expect(claves('4000-corrediza', { duo: true })).toContain('2298');
    expect(claves('4000-puerta-corrediza', { duo: true })).toContain('2319');
  });
  it('puerta con mosquitero usa el 2198', () => {
    expect(claves('4000-puerta-corrediza', { mosquiteros: 1 })).toContain('2198');
  });
  it('puerta: descuentos de la tabla Indalum', () => {
    const r = calcularPrecio(getTipo('4000-puerta-corrediza')!, d);
    expect(r.lineas.find((l) => l.concepto.startsWith('2316 '))!.piezas).toEqual([
      { uso: 'Hoja horizontal', largo: 91.1, cantidad: 4, corte: '45' },
      { uso: 'Hoja vertical', largo: 213.8, cantidad: 4, corte: '45' },
    ]);
    expect(r.lineas.find((l) => l.concepto.startsWith('2344 '))!.piezas![0]).toMatchObject({ largo: 213.5, cantidad: 2, corte: '90' });
    expect(linea(r, 'Vidrio CLARO 6 mm')!.cantidad).toBeCloseTo((153.4 * 199.5) / 10000, 2);
  });
  it('duo duplica el vidrio', () => {
    const sencilla = calcularPrecio(getTipo('4000-corrediza')!, d);
    const duo = calcularPrecio(getTipo('4000-corrediza')!, { ...d, duo: true });
    expect(linea(duo, 'Vidrio CLARO 6 mm')!.cantidad).toBeCloseTo(2 * linea(sencilla, 'Vidrio CLARO 6 mm')!.cantidad, 2);
  });
  it('puerta OXXO con adaptador OXXO y el nombre dice puerta o ventana', () => {
    expect(claves('4000-puerta-oxxo', { width: 360, hojasFijas: 2, hojasMoviles: 2 })).toEqual(['2314', '2316', '2344', '2292']);
    expect(nombreProducto(getTipo('4000-puerta-oxxo')!, { ...d, hojasFijas: 2, hojasMoviles: 4 })).toContain('Puerta OXXXXO');
    expect(nombreProducto(getTipo('4000-corrediza')!, d)).toContain('Ventana corrediza XO');
  });
});

describe('línea de 3"', () => {
  const d = { ...base, width: 150, height: 120, hojasFijas: 1, hojasMoviles: 1 };
  const piezas = (tipoId: string, extra: Record<string, unknown> = {}) =>
    Object.fromEntries(
      calcularPrecio(getTipo(tipoId)!, { ...d, ...extra })
        .lineas.filter((l) => l.tipo === 'perfil')
        .map((l) => [l.concepto.split(' ')[0], l.piezas!.map((p) => [p.uso, p.largo, p.cantidad, p.corte])]),
    );
  it('ventana XO: marco, hojas (fija y móvil), cercos y 2 traslapes, todo a 90°', () => {
    expect(piezas('3-corrediza')).toEqual({
      '7826': [['Jamba superior', 150, 1, '90'], ['Jamba lateral', 120, 2, '90']],
      '9957': [['Riel', 150, 1, '90']],
      '7836': [['Cabezal hoja fija', 71, 1, '90'], ['Cabezal hoja móvil', 65.8, 1, '90']],
      '7835': [['Zoclo hoja fija', 71, 1, '90'], ['Zoclo hoja móvil', 65.8, 1, '90']],
      '8681': [['Cerco fijo', 116.4, 1, '90']],
      '7843': [['Cerco', 116.4, 1, '90']],
      '7844': [['Traslape', 116.4, 2, '90']],
    });
  });
  it('puerta: zoclo de puerta arriba y abajo, cerco y traslape de puerta', () => {
    const p = piezas('3-puerta-corrediza');
    expect(p['7842']).toEqual([
      ['Cabezal hoja fija', 62.8, 1, '90'],
      ['Cabezal hoja móvil', 61, 1, '90'],
      ['Zoclo hoja fija', 62.8, 1, '90'],
      ['Zoclo hoja móvil', 61, 1, '90'],
    ]);
    expect(Object.keys(p)).toEqual(expect.arrayContaining(['7847', '7848']));
  });
  it('con mosquitero: jamba 7862, riel 9272 y mosquitero 6533/6534', () => {
    expect(Object.keys(piezas('3-corrediza', { mosquiteros: 1 }))).toEqual(expect.arrayContaining(['7862', '9272', '6533', '6534']));
  });
  it('OXXO: cercos al centro y adaptador OXXO; sin traslape entre las móviles', () => {
    const p = piezas('3-oxxo', { width: 300, hojasFijas: 2, hojasMoviles: 2 });
    expect(p['7828']).toEqual([['Adaptador OXXO', 116.4, 1, '90']]);
    expect(p['7844']).toEqual([['Traslape', 116.4, 4, '90']]);
    expect(p['7843']).toEqual([['Cerco', 116.4, 2, '90']]);
    expect(p['8681']).toEqual([['Cerco fijo', 116.4, 2, '90']]);
  });
  it('el riel de 3" no admite OXX ni XXX', () => {
    expect(calcularPrecio(getTipo('3-corrediza')!, { ...d, hojasMoviles: 2, orden: 'OXX' }).errores[0]).toMatch(/2 carriles/);
    expect(calcularPrecio(getTipo('3-corrediza')!, { ...d, hojasMoviles: 2, orden: 'XOX' }).errores).toEqual([]);
  });
  it('fijo de 3": bolsas, escalonado, canal y junquillo', () => {
    expect(Object.keys(piezas('3-fijo')).sort()).toEqual(['9112', '9114', '9135', '9136']);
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
    const r = calcularPrecio(getTipo('2500-corrediza')!, { ...base, width: 240, hojasFijas: 1, hojasMoviles: 3, orden: 'OXXX' });
    const l = r.lineas.find((x) => x.concepto.startsWith('Adaptador riel 2500'))!;
    expect(l.estado).toBe('no-encontrado');
    expect(l.importe).toBe(0);
  });

});
