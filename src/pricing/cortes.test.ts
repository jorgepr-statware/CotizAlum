import { describe, expect, it } from 'vitest';
import { CONFIG_CORTES, perdidaPorCorte, planearCortes, type ConfigCortes, type PlanCortes } from './cortes';
import { desglosarObra, type PiezaCorte, type ProductoObra } from './obra';
import { calcularPrecio, getTipo } from './catalog';
import { costoCompra, costosConTiras } from './compra';

const pz = (largo: number, cantidad: number, extra: Partial<PiezaCorte> = {}): PiezaCorte => ({
  perfil: 'P', color: 'negro', ventana: 'V1', uso: 'x', corte: '90', largo, cantidad, ...extra,
});
const cfg = (c: Partial<ConfigCortes> = {}): ConfigCortes => ({ ...CONFIG_CORTES, ...c });
const sinPerdida = { disco: 0, despunte: 0 };

/** Nada se pierde ni se inventa, y cada tira respeta su largo con disco y despunte. */
const verificar = (piezas: PiezaCorte[], c: ConfigCortes, plan: PlanCortes) => {
  const cuenta = (xs: { k: string; n: number }[]) => {
    const m: Record<string, number> = {};
    for (const { k, n } of xs) m[k] = (m[k] ?? 0) + n;
    return m;
  };
  const clave = (perfil: string, color: string, x: { largo: number; ventana: string; uso: string; corte: string }) => [perfil, color, x.largo, x.ventana, x.uso, x.corte].join('|');
  const pedidas = cuenta(piezas.map((p) => ({ k: clave(p.perfil, p.color, p), n: p.cantidad })));
  const salidas = cuenta(
    plan.grupos.flatMap((g) => [
      ...g.tiras.flatMap((t) => t.cortes.map((x) => ({ k: clave(g.perfil, g.color, x), n: t.repetir }))),
      ...g.noCaben.map((p) => ({ k: clave(g.perfil, g.color, p), n: p.cantidad })),
    ]),
  );
  expect(salidas).toEqual(pedidas);
  for (const g of plan.grupos) {
    for (const t of g.tiras) {
      const perdidas = t.cortes.map((x) => perdidaPorCorte(c.disco, x.corte) / 100);
      const minimo = t.cortes.reduce((s, x) => s + x.largo, 0) + perdidas.reduce((s, x) => s + x, 0) - Math.max(...perdidas);
      expect(minimo + (t.sobrante ? 0 : c.despunte) + t.resto).toBeLessThanOrEqual(t.largo + 1e-6);
    }
    for (const s of c.sobrantes.filter((x) => x.perfil === g.perfil && x.color === g.color)) {
      const usados = g.tiras.filter((t) => t.sobrante && t.largo === s.largo).reduce((n, t) => n + t.repetir, 0);
      const hay = c.sobrantes.filter((x) => x.perfil === g.perfil && x.color === g.color && x.largo === s.largo).reduce((n, x) => n + x.cantidad, 0);
      expect(usados).toBeLessThanOrEqual(hay);
    }
    expect(g.enPiezas + g.enRetazos + g.merma).toBeCloseTo(g.enTiras, 4);
  }
};

/** Mínimo de tiras por búsqueda exhaustiva (solo casos chicos, sin pérdidas). */
const minimoExacto = (largos: number[], cap: number) => {
  const xs = largos.slice().sort((a, b) => b - a);
  let mejor = xs.length;
  const ir = (i: number, libres: number[]) => {
    if (libres.length >= mejor) return;
    if (i === xs.length) return void (mejor = libres.length);
    const vistos = new Set<number>();
    libres.forEach((l, j) => {
      if (l < xs[i] || vistos.has(l)) return;
      vistos.add(l);
      ir(i + 1, libres.map((v, q) => (q === j ? v - xs[i] : v)));
    });
    ir(i + 1, [...libres, cap - xs[i]]);
  };
  ir(0, []);
  return mejor;
};

describe('plan de cortes', () => {
  it('encuentra el acomodo perfecto donde meter primero la más larga falla', () => {
    // 2 tiras exactas: 310+150+150 y 220+200+190
    const piezas = [pz(310, 1), pz(220, 1), pz(200, 1), pz(190, 1), pz(150, 2)];
    const plan = planearCortes(piezas, cfg(sinPerdida));
    expect(plan.nuevas).toBe(2);
    expect(plan.merma).toBeCloseTo(0);
  });

  it('usa el mínimo de tiras en 60 casos chicos comparados con búsqueda exhaustiva', () => {
    let s = 7;
    const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 60; i++) {
      const largos = Array.from({ length: 6 + Math.floor(r() * 6) }, () => Math.round(60 + r() * 300));
      const piezas = largos.map((l) => pz(l, 1));
      const plan = planearCortes(piezas, cfg(sinPerdida));
      verificar(piezas, cfg(sinPerdida), plan);
      expect(plan.nuevas, largos.join(',')).toBe(minimoExacto(largos, 610));
    }
  });

  it('cuenta el disco: dos piezas de 304.9 ya no caben en 6.10 con 4 mm', () => {
    expect(planearCortes([pz(304.9, 2)], cfg({ disco: 2, despunte: 0 })).nuevas).toBe(1);
    expect(planearCortes([pz(304.9, 2)], cfg({ disco: 4, despunte: 0 })).nuevas).toBe(2);
  });

  it('el corte a 45° pierde √2 veces el disco', () => {
    expect(perdidaPorCorte(4, '90')).toBe(40);
    expect(perdidaPorCorte(4, '45')).toBe(57);
  });

  it('una pieza del largo completo cabe si no hay despunte', () => {
    expect(planearCortes([pz(610, 1)], cfg({ despunte: 0 })).nuevas).toBe(1);
    expect(planearCortes([pz(610, 1)], cfg({ despunte: 1 })).grupos[0].noCaben).toHaveLength(1);
  });

  it('usa el sobrante del mismo perfil y color, y no el de otro', () => {
    const s = { id: 'a', perfil: 'P', color: 'negro', largo: 125, cantidad: 1 };
    expect(planearCortes([pz(120, 1)], cfg({ sobrantes: [s] }))).toMatchObject({ nuevas: 0, sobrantesUsados: 1 });
    expect(planearCortes([pz(120, 1)], cfg({ sobrantes: [{ ...s, color: 'gris' }] }))).toMatchObject({ nuevas: 1, sobrantesUsados: 0 });
  });

  it('una pieza que solo cabe en un sobrante largo lo usa; sin él, se reporta', () => {
    const s = { id: 'a', perfil: 'P', color: 'negro', largo: 700, cantidad: 1 };
    const piezas = [pz(650, 1), pz(100, 3)];
    const plan = planearCortes(piezas, cfg({ sobrantes: [s] }));
    expect(plan.grupos[0].noCaben).toEqual([]);
    expect(plan.sobrantesUsados).toBe(1);
    const sin = planearCortes(piezas, cfg());
    expect(sin.grupos[0].noCaben.map((p) => p.largo)).toEqual([650]);
    expect(sin.nuevas).toBe(1);
  });

  it('con 4.60 disponible compra menos metros', () => {
    const piezas = [pz(225, 2)];
    expect(planearCortes(piezas, cfg({ largos: [610, 460] })).grupos[0].comprar).toEqual([{ largo: 460, cantidad: 1 }]);
  });

  it('sin largos ni sobrantes no se cicla y reporta las piezas', () => {
    const plan = planearCortes([pz(100, 2), pz(50, 1)], cfg({ largos: [] }));
    expect(plan.nuevas).toBe(0);
    expect(plan.grupos[0].noCaben).toHaveLength(2);
  });
});

const prod = (id: string, tipoId: string, width: number, height: number, cantidad: number, datos: Record<string, unknown> = {}): ProductoObra => ({
  id, tipoId, width, height, cantidad,
  datos: { color: 'negro', vidrio: 'CLARO', grosor: '6', hojasFijas: 1, hojasMoviles: 1, hojas: 1, apertura: 'exterior', ...datos },
});
const OBRA = [
  prod('a', '4000-corrediza', 150, 120, 4, { mosquiteros: 1 }),
  prod('b', '4000-oxxo', 300, 220, 2, { hojasFijas: 2, hojasMoviles: 2 }),
  prod('c', '4000-fijo', 90, 60, 3),
  prod('d', '4000-corrediza', 180, 110, 3, { color: 'gris' }),
  prod('e', '2500-puerta-abatible', 90, 210, 2),
  prod('f', '2500-abatible', 60, 90, 5),
  prod('g', '2500-corrediza', 200, 120, 2, { mosquiteros: 1 }),
];
const TODAS = new Set(OBRA.map((p) => p.id));

describe('desglose de obra', () => {
  it('el total es la suma de precio unitario × cantidad', () => {
    const esperado = OBRA.reduce((s, p) => s + calcularPrecio(getTipo(p.tipoId)!, { ...p.datos, width: p.width, height: p.height }).total * p.cantidad, 0);
    expect(desglosarObra(OBRA, TODAS).total).toBeCloseTo(esperado, 2);
  });

  it('solo suma las ventanas elegidas y conserva su clave', () => {
    const d = desglosarObra(OBRA, new Set(['c']));
    expect(new Set(d.piezas.map((p) => p.ventana))).toEqual(new Set(['V3']));
    expect(d.lineas.find((l) => l.concepto === '12009 FIJO 69.61')!.cantidad).toBe(900);
  });

  it('separa el mismo perfil por color', () => {
    const marcos = desglosarObra(OBRA, TODAS).lineas.filter((l) => l.concepto === '2314 MARCO PERIMETRAL DOBLE');
    expect(marcos.map((l) => l.color).sort()).toEqual(['gris', 'negro']);
  });

  it('las piezas suman lo mismo que el desglose de perfiles', () => {
    const d = desglosarObra(OBRA, TODAS);
    const enPiezas = d.piezas.reduce((s, p) => s + p.largo * p.cantidad, 0);
    const enLineas = d.lineas.filter((l) => l.tipo === 'perfil').reduce((s, l) => s + l.cantidad, 0);
    expect(Math.abs(enPiezas - enLineas)).toBeLessThan(0.05 * d.piezas.length);
  });

  it('el plan de la obra completa corta todo, respeta cada tira y es reproducible', () => {
    const { piezas } = desglosarObra(OBRA, TODAS);
    const c = cfg({ largos: [610, 460], sobrantes: [{ id: 'x', perfil: '2297 HOJA PERIMETRAL REDONDA', color: 'negro', largo: 240, cantidad: 2 }] });
    const plan = planearCortes(piezas, c);
    verificar(piezas, c, plan);
    expect(plan.grupos.every((g) => g.noCaben.length === 0)).toBe(true);
    expect(planearCortes(piezas, c)).toEqual(plan);
  });
});

describe('costo con perfiles comprados', () => {
  it('cuesta lo mismo o más que el lineal, y suma vidrio y aditamentos igual', () => {
    const d = desglosarObra(OBRA, TODAS);
    const c = costoCompra(d, planearCortes(d.piezas, cfg()));
    expect(c.totalLineal).toBeCloseTo(d.total, 1);
    expect(c.perfilesCompra).toBeGreaterThanOrEqual(c.perfilesLineal);
    expect(c.totalCompra - c.totalLineal).toBeCloseTo(c.merma, 2);
    expect(c.sobrantes).toBe(0);
  });

  it('cada tira se cobra a su largo; 4.60 proporcional a 6.10', () => {
    const d = desglosarObra([prod('x', '4000-fijo', 200, 100, 1)], new Set(['x']));
    const marco = d.lineas.find((l) => l.concepto.startsWith('12009'))!;
    const precioCm = marco.importe / marco.cantidad;
    const con610 = costoCompra(d, planearCortes(d.piezas, cfg())).perfiles.find((p) => p.perfil === marco.concepto)!;
    expect(con610.comprado).toBeCloseTo(610 * precioCm, 6); // 2·200 + 2·100 cabe en una tira
    const con460 = costoCompra(d, planearCortes(d.piezas, cfg({ largos: [460] }))).perfiles.find((p) => p.perfil === marco.concepto)!;
    expect(con460.comprado).toBeCloseTo(2 * 460 * precioCm, 6);
  });

  it('el sobrante usado se reporta aparte y no se compra', () => {
    const d = desglosarObra([prod('x', '4000-fijo', 200, 100, 1)], new Set(['x']));
    const marco = d.lineas.find((l) => l.concepto.startsWith('12009'))!;
    const s = { id: 's', perfil: marco.concepto, color: 'negro', largo: 650, cantidad: 1 };
    const c = costoCompra(d, planearCortes(d.piezas, cfg({ sobrantes: [s] }))).perfiles.find((p) => p.perfil === marco.concepto)!;
    expect(c.comprado).toBe(0);
    expect(c.sobrantes).toBeCloseTo(650 * (marco.importe / marco.cantidad), 6);
  });

  it('cobrar en tiras enteras: la merma se reparte según el aluminio de cada ventana', () => {
    const items = OBRA.map((p) => {
      const r = calcularPrecio(getTipo(p.tipoId)!, { ...p.datos, width: p.width, height: p.height });
      return { ...p, precioUnitario: r.total };
    });
    const d = desglosarObra(items, TODAS);
    const c = costoCompra(d, planearCortes(d.piezas, cfg()));
    const con = costosConTiras(items, c);
    const suma = (xs: typeof items) => xs.reduce((s, i) => s + i.precioUnitario * i.cantidad, 0);
    expect(suma(con) - suma(items)).toBeCloseTo(c.merma, 0);
    con.forEach((x, i) => expect(x.precioUnitario).toBeGreaterThanOrEqual(items[i].precioUnitario));
    // proporcional al aluminio de cada una
    const alu = (p: (typeof items)[number]) =>
      calcularPrecio(getTipo(p.tipoId)!, { ...p.datos, width: p.width, height: p.height }).lineas.filter((l) => l.tipo === 'perfil').reduce((s, l) => s + l.importe, 0);
    const [a, b] = [0, 1].map((i) => (con[i].precioUnitario - items[i].precioUnitario) / alu(items[i]));
    expect(a).toBeCloseTo(b, 2);
  });
});
