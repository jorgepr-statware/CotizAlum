import { describe, expect, it } from 'vitest';
import { SERIES, calcularPrecio, getTipo, nombreProducto, partesProducto, valoresIniciales } from './catalog';
import { desglosarObra } from './obra';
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
        if (tipo.icono === 'compuesta' || tipo.icono === 'bandera') Object.assign(datos, { height: 250, width: 150 }, valoresIniciales(tipo, base));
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
  it('ventana XO: jamba c/mosq arriba, riel s/mosq abajo, jambas a los lados −2.6; hojas con perfiles de puerta', () => {
    expect(piezas('3-corrediza')).toEqual({
      '7862': [['Jamba superior', 150, 1, '90']],
      '9957': [['Riel', 150, 1, '90']],
      '7826': [['Jamba lateral', 117.4, 2, '90']],
      '7836': [['Cabezal', 65.8, 2, '90']],
      '7842': [['Zoclo', 65.8, 2, '90']],
      '7847': [['Cerco hoja fija', 117, 1, '90'], ['Cerco hoja móvil', 116, 1, '90']],
      '7848': [['Traslape hoja fija', 117, 1, '90'], ['Traslape hoja móvil', 116, 1, '90']],
    });
  });
  it('puerta: mismos perfiles que la ventana', () => {
    expect(Object.keys(piezas('3-puerta-corrediza')).sort()).toEqual(Object.keys(piezas('3-corrediza')).sort());
  });
  it('con mosquitero: adaptador 9966 al ancho, mosquitero ancho ÷ hojas + 1 y alto − 1.8', () => {
    const p = piezas('3-corrediza', { mosquiteros: 1 });
    expect(p['9966']).toEqual([['Adaptador p/mosquitero', 150, 1, '90']]);
    expect(p['7862']).toEqual([['Jamba superior', 150, 1, '90']]);
    expect(p['9272']).toBeUndefined();
    expect(p['6533']).toEqual([['Mosquitero horizontal', 76, 2, '90']]);
    expect(p['6534']).toEqual([['Mosquitero vertical', 118.2, 2, '90']]);
    expect(piezas('3-corrediza')['9966']).toBeUndefined();
  });
  it('OXXO: cercos al centro y adaptador OXXO; sin traslape entre las móviles', () => {
    const p = piezas('3-oxxo', { width: 300, hojasFijas: 2, hojasMoviles: 2 });
    expect(p['7828']).toEqual([['Adaptador OXXO', 116, 1, '90']]);
    expect(p['7848']).toEqual([['Traslape hoja fija', 117, 2, '90'], ['Traslape hoja móvil', 116, 2, '90']]);
    expect(p['7847']).toEqual([['Cerco hoja fija', 117, 2, '90'], ['Cerco hoja móvil', 116, 2, '90']]);
  });
  it('XO cabe en el riel: sin avisos', () => {
    expect(calcularPrecio(getTipo('3-corrediza')!, d).avisos).toBeUndefined();
  });
  it('OXO: una fija va al piso como fijo de 3", del ancho de su hoja, con aviso', () => {
    const r = calcularPrecio(getTipo('3-corrediza')!, { ...d, width: 240, hojasFijas: 2, hojasMoviles: 1 });
    expect(r.errores).toEqual([]);
    expect(r.avisos![0]).toMatch(/1 fija\(s\) van al piso/);
    const p = piezas('3-corrediza', { width: 240, hojasFijas: 2, hojasMoviles: 1 });
    expect(p['9136']).toEqual([
      ['Escalonado horizontal (fijo de piso)', 80, 2, '90'],
      ['Escalonado vertical (fijo de piso)', 120, 2, '90'],
    ]);
    expect(p['9112']).toEqual([
      ['Junquillo horizontal (fijo de piso)', 74.2, 2, '90'],
      ['Junquillo vertical (fijo de piso)', 111, 2, '90'],
    ]);
    // en el riel queda XO: 1 cabezal de fija y 1 de móvil, 2 traslapes
    expect(p['7836']).toEqual([['Cabezal', 70.8, 2, '90']]);
    expect(p['7848']).toEqual([['Traslape hoja fija', 117, 1, '90'], ['Traslape hoja móvil', 116, 1, '90']]);
  });
  it('OXOX: la segunda fija va al piso', () => {
    const r = calcularPrecio(getTipo('3-corrediza')!, { ...d, width: 400, hojasFijas: 2, hojasMoviles: 2, orden: 'OXOX' });
    expect(r.errores).toEqual([]);
    expect(r.avisos!.some((a) => /pendiente/.test(a))).toBe(true);
  });
  it('XOX, XX y XXX se permiten con aviso de fórmula pendiente', () => {
    for (const x of [
      { hojasFijas: 1, hojasMoviles: 2, orden: 'XOX' },
      { hojasFijas: 0, hojasMoviles: 2 },
      { hojasFijas: 0, hojasMoviles: 3 },
    ]) {
      const r = calcularPrecio(getTipo('3-corrediza')!, { ...d, width: 300, ...x });
      expect(r.errores).toEqual([]);
      expect(r.avisos![0]).toMatch(/Fórmula pendiente/);
    }
  });
  it('fijo de 3": escalonado en los 4 lados sin descuento; junquillo −5.8 y −9', () => {
    const p = piezas('3-fijo');
    expect(Object.keys(p).sort()).toEqual(['9112', '9136']);
    expect(p['9136']).toEqual([['Escalonado horizontal', 150, 2, '90'], ['Escalonado vertical', 120, 2, '90']]);
    expect(p['9112']).toEqual([['Junquillo horizontal', 144.2, 2, '90'], ['Junquillo vertical', 111, 2, '90']]);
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
    expect(findAditamento('Brazo de Friccion')!.precio).toBe(1);
  });
  it('un perfil sin clave sale sin precio, con aviso', () => {
    const r = calcularPrecio(getTipo('2500-corrediza')!, { ...base, width: 240, hojasFijas: 1, hojasMoviles: 3, orden: 'OXXX' });
    const l = r.lineas.find((x) => x.concepto.startsWith('Adaptador riel 2500'))!;
    expect(l.estado).toBe('no-encontrado');
    expect(l.importe).toBe(0);
  });

});

describe('ventana compuesta', () => {
  const rec = { vidrio: 'CLARO', grosor: '6' };
  const compuesta = (id: string, extra: Record<string, unknown> = {}) => {
    const tipo = getTipo(id)!;
    const d = { width: 250, height: 300, color: 'negro', ...valoresIniciales(tipo, rec), ...extra };
    return { tipo, d, r: calcularPrecio(tipo, d) };
  };
  const modulo = (tipoId: string, alto: number, datos: Record<string, unknown> = {}, restante = false) => ({
    tipoId,
    alto,
    ...(restante ? { restante: true } : {}),
    datos: { ...valoresIniciales(getTipo(tipoId)!, rec), ...datos },
  });

  it('3": fijo de 100 abajo + corrediza con el resto (200); cada módulo completo y 1 moldura unión natural al ancho', () => {
    const { r } = compuesta('3-compuesta');
    expect(r.errores).toEqual([]);
    const fijo = calcularPrecio(getTipo('3-fijo')!, { ...rec, color: 'negro', width: 250, height: 100 });
    const corr = calcularPrecio(getTipo('3-corrediza')!, { ...valoresIniciales(getTipo('3-corrediza')!, rec), color: 'negro', width: 250, height: 200 });
    const moldura = r.lineas.find((l) => l.concepto.startsWith('10266'))!;
    expect(moldura.color).toBe('natural');
    expect(moldura.piezas).toEqual([{ uso: 'Moldura unión', largo: 250, cantidad: 1, corte: '90' }]);
    expect(r.total).toBeCloseTo(fijo.total + corr.total + moldura.importe, 1);
    // las piezas dicen de qué módulo son
    expect(r.lineas.find((l) => l.concepto.startsWith('9136'))!.piezas![0].uso).toBe('M1 Escalonado horizontal');
    expect(r.lineas.find((l) => l.concepto.startsWith('9957'))!.nota).toMatch(/^Módulo 2 \(corrediza XO\)/);
  });

  it('la moldura se cobra en natural aunque la ventana sea negra, y en el plan de cortes va en su color', () => {
    const { d, r } = compuesta('3-compuesta');
    const m = r.lineas.find((l) => l.concepto.startsWith('10266'))!;
    expect(m.importe).toBeCloseTo((PERFILES.find((p) => p.clave === 10266)!.precios.natural / 610) * 250, 6);
    const obra = desglosarObra([{ id: 'a', tipoId: '3-compuesta', width: 250, height: 300, cantidad: 1, datos: d }], new Set(['a']));
    expect(obra.piezas.find((p) => p.perfil.startsWith('10266'))!.color).toBe('natural');
    expect(obra.piezas.find((p) => p.perfil.startsWith('9136'))!.color).toBe('negro');
  });

  it('fijo + corrediza + fijo: 2 molduras; cada módulo con su vidrio', () => {
    const modulos = [modulo('3-fijo', 80), modulo('3-corrediza', 0, {}, true), modulo('3-fijo', 60, { vidrio: 'CLARO', grosor: '4' })];
    const { tipo, d, r } = compuesta('3-compuesta', { modulos });
    expect(r.errores).toEqual([]);
    expect(r.lineas.find((l) => l.concepto.startsWith('10266'))!.piezas![0].cantidad).toBe(2);
    expect(r.lineas.filter((l) => l.tipo === 'vidrio').map((l) => l.concepto).sort()).toEqual(['Vidrio CLARO 4 mm', 'Vidrio CLARO 6 mm', 'Vidrio CLARO 6 mm']);
    expect(partesProducto(tipo, d).titulo).toBe('Ventana compuesta: fijo + corrediza XO + fijo');
    expect(partesProducto(tipo, d).cristal).toBe('CLARO 6 mm / CLARO 4 mm');
  });

  it('4000: sin pieza de unión; con un módulo de puerta es "Puerta compuesta"', () => {
    const { r } = compuesta('4000-compuesta');
    expect(r.errores).toEqual([]);
    expect(r.lineas.some((l) => l.color)).toBe(false);
    const modulos = [modulo('4000-puerta-corrediza', 0, {}, true), modulo('4000-fijo', 50)];
    const p = compuesta('4000-compuesta', { modulos });
    expect(p.r.errores).toEqual([]);
    expect(p.tipo.categoriaDe!(p.d)).toBe('puerta');
    expect(nombreProducto(p.tipo, p.d)).toMatch(/^Puerta compuesta: puerta corrediza XO \+ fijo, Serie 4000/);
  });

  it('valida el restante y que los altos quepan', () => {
    const sinResto = [modulo('3-fijo', 100), modulo('3-corrediza', 200)];
    expect(compuesta('3-compuesta', { modulos: sinResto }).r.errores[0]).toMatch(/alto restante/);
    const noCabe = [modulo('3-fijo', 320), modulo('3-corrediza', 0, {}, true)];
    expect(compuesta('3-compuesta', { modulos: noCabe }).r.errores[0]).toMatch(/Módulo 2: el alto/);
    const sinVidrio = [modulo('3-fijo', 100, { vidrio: undefined }), modulo('3-corrediza', 0, {}, true)];
    expect(compuesta('3-compuesta', { modulos: sinVidrio }).r.errores[0]).toMatch(/^Módulo 1 \(fijo\): Selecciona el tipo de vidrio/);
  });
});

describe('puertas tradicionales y proyección S-35', () => {
  const d = { width: 90, height: 210, color: 'negro', vidrio: 'CLARO', grosor: '6' };
  const piezas = (tipoId: string, extra: Record<string, unknown> = {}) => {
    const r = calcularPrecio(getTipo(tipoId)!, { ...d, ...extra });
    return Object.fromEntries(r.lineas.filter((l) => l.tipo === 'perfil').map((l) => [l.concepto.split(' ')[0], l.piezas!.map((p) => [p.uso, p.largo, p.cantidad, p.corte])]));
  };
  const herrajes = (tipoId: string, extra: Record<string, unknown> = {}) =>
    Object.fromEntries(calcularPrecio(getTipo(tipoId)!, { ...d, ...extra }).lineas.filter((l) => l.tipo === 'aditamento' && l.unidad === 'pza').map((l) => [l.concepto, l.cantidad]));

  it('1750 de vidrio: batiente 8550 arriba y lados, cerco chapa, cabezal, zoclo y junquillo en 2 caras; todo a 90°, sin descuentos (pendientes)', () => {
    expect(piezas('1750-puerta-batiente')).toEqual({
      '8550': [['Marco superior', 90, 1, '90'], ['Marco lateral', 210, 2, '90']],
      '9204': [['Cerco', 210, 2, '90']],
      '9207': [['Cabezal', 90, 1, '90']],
      '9187': [['Zoclo', 90, 1, '90']],
      '6370': [['Junquillo horizontal', 90, 4, '90'], ['Junquillo vertical', 210, 4, '90']],
    });
    expect(herrajes('1750-puerta-batiente')).toMatchObject({ Bisagra: 4, 'Chapa Doble Manija': 1 });
    expect(calcularPrecio(getTipo('1750-puerta-batiente')!, d).avisos![0]).toMatch(/Descuentos de corte pendientes/);
  });

  it('vidrio/vidrio: intermedio a lo ancho a 1 m; 2 vidrios con su junquillo', () => {
    const p = piezas('1750-puerta-batiente', { tipoPuerta: 'vidrio-vidrio' });
    expect(p['9183']).toEqual([['Intermedio', 90, 1, '90']]);
    expect(p['6370']).toEqual([
      ['Junquillo horizontal', 90, 8, '90'],
      ['Junquillo vertical', 100, 4, '90'],
      ['Junquillo vertical', 110, 4, '90'],
    ]);
  });

  it('duela a 1 cara (lisa 6617) o a 2 caras (doble vista 27050): tiras de 12.5 cm al ancho, sin vidrio ni junquillo', () => {
    const una = calcularPrecio(getTipo('1750-puerta-batiente')!, { ...d, tipoPuerta: 'duela', vidrio: undefined, grosor: undefined });
    expect(una.errores).toEqual([]);
    expect(una.lineas.some((l) => l.tipo === 'vidrio')).toBe(false);
    expect(piezas('1750-puerta-batiente', { tipoPuerta: 'duela' })['6617']).toEqual([['Duela', 90, 17, '90']]); // 210 / 12.5 = 16.8
    expect(piezas('1750-puerta-batiente', { tipoPuerta: 'duela' })['6370']).toBeUndefined();
    expect(piezas('1750-puerta-batiente', { tipoPuerta: 'duela', duelaCaras: '2' })['27050']).toEqual([['Duela', 90, 17, '90']]);
  });

  it('vidrio/duela: duela abajo hasta 1 m (8 tiras) y vidrio arriba', () => {
    const r = calcularPrecio(getTipo('1750-puerta-batiente')!, { ...d, tipoPuerta: 'vidrio-duela' });
    expect(r.lineas.find((l) => l.concepto.startsWith('6617'))!.piezas).toEqual([{ uso: 'Duela', largo: 90, cantidad: 8, corte: '90' }]);
    expect(r.lineas.find((l) => l.tipo === 'vidrio')!.cantidad).toBeCloseTo((90 * 110) / 10000, 2);
    expect(nombreProducto(getTipo('1750-puerta-batiente')!, { ...d, tipoPuerta: 'vidrio-duela' })).toMatch(/^Puerta batiente de vidrio\/duela, duela a 1 cara, Serie 1750/);
  });

  it('especial: tableros a mano de abajo hacia arriba, intermedios entre ellos; sin vidrio no pide vidrio', () => {
    const tableros = [{ tipo: 'duela', alto: 50 }, { tipo: 'vidrio', alto: 100 }, { tipo: 'duela', alto: 0 }];
    const p = piezas('3-puerta-abatible', { tipoPuerta: 'especial', tableros });
    expect(p['9082']).toEqual([['Intermedio', 90, 2, '90']]);
    expect(p['6617']).toEqual([['Duela', 90, 4 + 5, '90']]); // 50 → 4, 60 → 5
    const soloDuela = calcularPrecio(getTipo('3-puerta-abatible')!, { ...d, vidrio: undefined, tipoPuerta: 'especial', tableros: [{ tipo: 'duela', alto: 0 }] });
    expect(soloDuela.errores).toEqual([]);
    expect(partesProducto(getTipo('3-puerta-abatible')!, { ...d, tipoPuerta: 'duela' }).cristal).toBe('');
  });

  it('abatible de 3": canal liso 8591, cerco puerta, cabezal, zoclo puerta, sin junquillo', () => {
    const p = piezas('3-puerta-abatible');
    expect(Object.keys(p).sort()).toEqual(['7836', '7842', '7847', '8591']);
    expect(p['8591']).toEqual([['Marco superior', 90, 1, '90'], ['Marco lateral', 210, 2, '90']]);
    expect(herrajes('3-puerta-abatible')).toMatchObject({ Bisagra: 4, 'Chapa Doble Manija': 1 });
  });

  it('cotizaciones anteriores con "intermedio" se leen como vidrio/vidrio', () => {
    expect(piezas('1750-puerta-batiente', { intermedio: true })['9183']).toEqual([['Intermedio', 90, 1, '90']]);
  });

  it('puerta bandera: puerta + fijo de otra serie al lado; cada uno completo, sin pieza de unión', () => {
    const tipo = getTipo('1750-bandera')!;
    const lateral = { tipoId: '4000-fijo', ancho: 60, datos: { vidrio: 'CLARO', grosor: '6' } };
    const datos = { ...d, width: 150, tipoPuerta: 'vidrio', lateral };
    const r = calcularPrecio(tipo, datos);
    expect(r.errores).toEqual([]);
    const puerta = calcularPrecio(getTipo('1750-puerta-batiente')!, { ...d, width: 90 });
    const fijo = calcularPrecio(getTipo('4000-fijo')!, { ...lateral.datos, color: 'negro', width: 60, height: 210 });
    expect(r.total).toBeCloseTo(puerta.total + fijo.total, 1);
    expect(r.lineas.find((l) => l.concepto.startsWith('9207'))!.piezas![0]).toMatchObject({ uso: 'P Cabezal', largo: 90 });
    expect(tipo.categoriaDe?.(datos) ?? tipo.categoria).toBe('puerta');
    expect(partesProducto(tipo, datos).titulo).toBe('Puerta bandera: puerta batiente de vidrio + fijo Serie 4000');
    expect(calcularPrecio(tipo, { ...datos, lateral: { ...lateral, ancho: 160 } }).errores[0]).toMatch(/no queda espacio para la puerta/);
  });

  it('la bandera de 3" empieza con un fijo de 3" de 60 y deja elegir fijos y corredizas de cualquier serie', () => {
    const tipo = getTipo('3-bandera')!;
    const ini = valoresIniciales(tipo, { vidrio: 'CLARO', grosor: '6' });
    expect(ini.lateral).toMatchObject({ tipoId: '3-fijo', ancho: 60 });
    const ids = tipo.inputs.find((i) => i.type === 'lateral')!.tiposModulo!().map((t) => t.id);
    expect(ids).toEqual(expect.arrayContaining(['3-fijo', '3-corrediza', '4000-fijo', '4000-corrediza', '2500-fijo', '2500-corrediza']));
    expect(ids.some((id) => /oxxo|puerta|compuesta/.test(id))).toBe(false);
    expect(calcularPrecio(tipo, { ...d, width: 150, ...ini }).errores).toEqual([]);
  });

  it('S-35: contramarco 12273 sin descuento y marco colonial 12274 − 5 en 4 lados a 45°; operador, 2 bisagras Eurovent y cierre final opcional', () => {
    expect(piezas('s35-proyeccion', { width: 100, height: 60 })).toEqual({
      '12273': [['Contramarco horizontal', 100, 2, '45'], ['Contramarco vertical', 60, 2, '45']],
      '12274': [['Marco horizontal', 95, 2, '45'], ['Marco vertical', 55, 2, '45']],
    });
    expect(herrajes('s35-proyeccion')).toMatchObject({ 'Operador de Brazo Largo': 1, 'Bisagra Eurovent': 2 });
    expect(herrajes('s35-proyeccion')['Cierre Final']).toBeUndefined();
    expect(herrajes('s35-proyeccion', { cierreFinal: true })['Cierre Final']).toBe(1);
    // mosquitero opcional: solera 5173 en 4 lados a 45°, tela y vinil cola de rata
    expect(piezas('s35-proyeccion', { width: 100, height: 60 })['5173']).toBeUndefined();
    expect(piezas('s35-proyeccion', { width: 100, height: 60, mosquitero: true })['5173']).toEqual([
      ['Mosquitero horizontal', 96, 2, '45'],
      ['Mosquitero vertical', 56, 2, '45'],
    ]);
    const m = calcularPrecio(getTipo('s35-proyeccion')!, { ...d, width: 100, height: 60, mosquitero: true });
    expect(m.lineas.find((l) => l.concepto === 'Tela Mosquitera')!.cantidad).toBeCloseTo((96 * 56) / 10000, 2);
    expect(m.lineas.find((l) => l.concepto === 'Vinil Cola de Rata')!.cantidad).toBeCloseTo(3.04, 6);
    expect(m.lineas.find((l) => l.tipo === 'vidrio')!.cantidad).toBeCloseTo((95.5 * 55.5) / 10000, 2);
    expect(m.avisos).toBeUndefined();
    expect(nombreProducto(getTipo('s35-proyeccion')!, { ...d, mosquitero: true })).toMatch(/con mosquitero/);
    // herrajes nuevos en la lista
    for (const h of ['Chapa Doble Manija', 'Operador de Brazo Largo', 'Bisagra Eurovent', 'Cierre Final', 'Vinil Cola de Rata']) expect(findAditamento(h), h).toBeDefined();
  });
});

describe('serie 3800 (Indalum)', () => {
  const d = { width: 150, height: 120, color: 'negro', vidrio: 'CLARO', grosor: '6', hojasFijas: 1, hojasMoviles: 1 };
  const r = (tipoId: string, extra: Record<string, unknown> = {}) => calcularPrecio(getTipo(tipoId)!, { ...d, ...extra });
  const piezas = (tipoId: string, extra: Record<string, unknown> = {}) =>
    Object.fromEntries(r(tipoId, extra).lineas.filter((l) => l.tipo === 'perfil').map((l) => [l.concepto.split(' ')[0], l.piezas!.map((p) => [p.uso, Math.round(p.largo * 100) / 100, p.cantidad, p.corte])]));

  it('ventana XO: riel doble H−2.5, jamba V, zoclo y cabezal (H−10.2)/2, cerco y traslape V−6.8, vidrio (H−19.8)/2 × V−19.1', () => {
    expect(piezas('3800-corrediza')).toEqual({
      '22263': [['Riel', 147.5, 2, '90']],
      '22208': [['Jamba', 120, 2, '90']],
      '12240': [['Zoclo y cabezal', 69.9, 4, '90']],
      '12288': [['Cerco', 113.2, 2, '90']],
      '12297': [['Traslape', 113.2, 2, '90']],
    });
    expect(r('3800-corrediza').lineas.find((l) => l.tipo === 'vidrio')!.cantidad).toBeCloseTo((65.1 * 100.9 * 2) / 10000, 2);
  });

  it('puerta: zoclo y cabezal (H−9.3)/2, vidrio (H−25.4)/2 × V−22.8; con 3 hojas el vidrio es (H−31.6)/3', () => {
    expect(piezas('3800-puerta-corrediza', { height: 210 })['12245']).toEqual([['Zoclo y cabezal', 70.35, 4, '90']]);
    expect(r('3800-puerta-corrediza', { height: 210 }).lineas.find((l) => l.tipo === 'vidrio')!.cantidad).toBeCloseTo((62.3 * 187.2 * 2) / 10000, 2);
    const tres = r('3800-puerta-corrediza', { width: 240, height: 210, hojasFijas: 1, hojasMoviles: 2, orden: 'OXX' });
    expect(tres.lineas.find((l) => l.tipo === 'vidrio')!.cantidad).toBeCloseTo((((240 - 31.6) / 3) * 187.2 * 3) / 10000, 2);
  });

  it('3 carriles: riel triple y jamba triple; más de 3 no se permite', () => {
    const p = piezas('3800-corrediza', { width: 240, hojasFijas: 1, hojasMoviles: 2, orden: 'OXX' });
    expect(p['22264']).toBeDefined();
    expect(p['12209']).toEqual([['Jamba', 120, 2, '90']]);
    expect(r('3800-corrediza', { width: 300, hojasFijas: 1, hojasMoviles: 3, orden: 'OXXX' }).errores[0]).toMatch(/riel triple/);
  });

  it('mosquitero como Indalum: no cambia el riel; cabezal mosquitero, guía y hoja mosquitero', () => {
    const p = piezas('3800-corrediza', { mosquiteros: 1 });
    expect(p['22263']).toBeDefined();
    expect(p['12271']).toEqual([['Cabezal mosquitero', 150, 1, '90']]);
    expect(p['12272']).toEqual([['Guía mosquitero horizontal', 150, 1, '45'], ['Guía mosquitero vertical', 114.5, 2, '45-90']]);
    expect(p['2138']).toEqual([['Mosquitero horizontal', 76.75, 2, '45'], ['Mosquitero vertical', 114.8, 2, '45']]);
  });

  it('duo: perfiles duo y doble vidrio; OXXO con cercos al centro y adaptador', () => {
    const p = piezas('3800-corrediza', { duo: true });
    expect(Object.keys(p)).toEqual(expect.arrayContaining(['12241', '12289', '12298']));
    expect(r('3800-corrediza', { duo: true }).lineas.find((l) => l.tipo === 'vidrio')!.cantidad).toBeCloseTo(2 * r('3800-corrediza').lineas.find((l) => l.tipo === 'vidrio')!.cantidad, 1);
    const o = piezas('3800-oxxo', { width: 300, hojasFijas: 2, hojasMoviles: 2 });
    expect(o['12292']).toEqual([['Adaptador OXXO', 113.2, 1, '90']]);
    expect(o['12288']).toEqual([['Cerco', 113.2, 4, '90']]);
    expect(o['12297']).toEqual([['Traslape', 113.2, 4, '90']]);
  });
});
