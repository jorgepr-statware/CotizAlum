/**
 * Plan de cortes de perfiles: acomoda las piezas en tiras (nuevas o sobrantes) con la menor merma posible.
 * Cada combinación perfil + color se resuelve por separado.
 *
 * Prioridades, en orden:
 *   1. comprar la menor longitud de tira nueva,
 *   2. generar la menor merma (disco, despunte y puntas que ya no sirven),
 *   3. dejar los retazos útiles lo más largos posible.
 *
 * Método: se llena tira por tira buscando la mejor combinación de piezas y después se deshacen y
 * rearman grupos de tiras muchas veces, conservando solo las mejoras. Es determinista: con los mismos
 * datos siempre da el mismo plan. No garantiza el óptimo matemático, pero queda en él o muy cerca.
 *
 * Internamente se trabaja en décimas de milímetro enteras para no arrastrar decimales.
 */
import type { TipoCorte } from './breakdown';
import type { PiezaCorte } from './obra';

export interface Sobrante {
  id: string;
  perfil: string;
  color: string;
  /** cm aprovechables */
  largo: number;
  cantidad: number;
}

export interface ConfigCortes {
  /** Largos de tira nueva que se pueden comprar (cm). */
  largos: number[];
  /** Material que se come el disco en un corte recto (mm). A 45° se pierde √2 veces más a lo largo del perfil. */
  disco: number;
  /** Lo que se recorta en la punta de cada tira nueva (cm). */
  despunte: number;
  /** Desde este largo un retazo se guarda y no cuenta como merma (cm). */
  retazoMin: number;
  sobrantes: Sobrante[];
}

export const LARGOS_COMUNES = [610, 460];
export const CONFIG_CORTES: ConfigCortes = { largos: [610], disco: 4, despunte: 1, retazoMin: 30, sobrantes: [] };

export interface CorteTira {
  largo: number;
  corte: TipoCorte;
  ventana: string;
  uso: string;
}

export interface Tira {
  largo: number;
  sobrante: boolean;
  cortes: CorteTira[];
  /** Lo que queda al final de la tira (cm). */
  resto: number;
  /** true si el resto alcanza el mínimo para guardarse. */
  restoUtil: boolean;
  /** Cuántas tiras se cortan exactamente igual. */
  repetir: number;
}

export interface GrupoCortes {
  perfil: string;
  color: string;
  tiras: Tira[];
  comprar: { largo: number; cantidad: number }[];
  /** Piezas que no caben en ninguna tira disponible. */
  noCaben: PiezaCorte[];
  /** Totales en cm. */
  enPiezas: number;
  enTiras: number;
  enRetazos: number;
  merma: number;
}

export interface PlanCortes {
  grupos: GrupoCortes[];
  nuevas: number;
  sobrantesUsados: number;
  enPiezas: number;
  enTiras: number;
  enRetazos: number;
  merma: number;
}

const U = 100; // unidades internas por cm

export const perdidaPorCorte = (disco: number, corte: TipoCorte) => Math.ceil(disco * (U / 10) * (corte === '90' ? 1 : Math.SQRT2));

interface Clase {
  /** largo + pérdida del corte */
  ocupa: number;
  total: number;
  piezas: CorteTira[];
}
interface Barra {
  largo: number;
  sobrante: boolean;
  /** Piezas por clase. */
  n: number[];
  /** Espacio libre después del último corte (nunca negativo). */
  resto: number;
}

/** Generador pseudoaleatorio con semilla fija, para que el plan sea reproducible. */
const azar = (semilla: number) => () => {
  semilla = (semilla + 0x6d2b79f5) | 0;
  let t = Math.imul(semilla ^ (semilla >>> 15), 1 | semilla);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

/** Mejor llenado de una tira: obliga una pieza de la clase `fija` (o ninguna si es −1). */
const llenar = (clases: Clase[], quedan: number[], capacidad: number, fija: number, usar: (i: number) => boolean, nodosMax = 3000): number[] => {
  const n = clases.map(() => 0);
  let libre = capacidad;
  if (fija >= 0) {
    n[fija] = 1;
    libre -= clases[fija].ocupa;
  }
  let mejor = n.slice();
  let mejorLibre = libre;
  let nodos = 0;
  const bajar = (i: number, l: number) => {
    if (l < mejorLibre) {
      mejorLibre = l;
      mejor = n.slice();
    }
    if (i >= clases.length || mejorLibre === 0 || nodos++ > nodosMax) return;
    const base = n[i];
    const max = usar(i) ? Math.min(quedan[i] - base, Math.floor(l / clases[i].ocupa)) : 0;
    for (let k = max; k >= 0; k--) {
      n[i] = base + k;
      bajar(i + 1, l - k * clases[i].ocupa);
      if (mejorLibre === 0 || nodos > nodosMax) break;
    }
    n[i] = base;
  };
  bajar(0, libre);
  return mejor;
};

const acomodar = (
  clases: Clase[],
  demanda: number[],
  largos: number[],
  sobrantes: number[],
  cap: (largo: number, sobrante: boolean) => number,
  rnd: (() => number) | null,
): { barras: Barra[]; libres: number[] } | null => {
  const quedan = demanda.slice();
  const barras: Barra[] = [];
  const libres: number[] = [];
  const agregar = (largo: number, sobrante: boolean, n: number[]) => {
    let ocupado = 0;
    n.forEach((k, i) => {
      quedan[i] -= k;
      ocupado += k * clases[i].ocupa;
    });
    barras.push({ largo, sobrante, n, resto: cap(largo, sobrante) - ocupado });
  };
  /** Variación al azar: a veces ignora algunas clases al rellenar. */
  const filtro = () => {
    if (!rnd || rnd() < 0.4) return () => true;
    const ignora = clases.map(() => rnd() < 0.25);
    return (i: number) => !ignora[i];
  };

  const orden = sobrantes.slice().sort((a, b) => a - b);
  if (rnd) for (let i = orden.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [orden[i], orden[j]] = [orden[j], orden[i]];
  }
  for (const largo of orden) {
    const n = rnd && rnd() < 0.15 ? [] : llenar(clases, quedan, cap(largo, true), -1, filtro());
    if (n.some((k) => k > 0)) agregar(largo, true, n);
    else libres.push(largo);
  }

  for (;;) {
    const pendientes = quedan.flatMap((k, i) => (k > 0 ? [i] : []));
    if (!pendientes.length) break;
    // Las clases van de mayor a menor: la primera pendiente es la pieza más larga
    const fija = rnd && rnd() < 0.2 ? pendientes[Math.floor(rnd() * pendientes.length)] : pendientes[0];
    let mejor: { largo: number; n: number[]; nota: number } | null = null;
    const f = filtro();
    for (const largo of largos) {
      const c = cap(largo, false);
      if (clases[fija].ocupa > c) continue;
      const n = llenar(clases, quedan, c, fija, f);
      const ocupado = n.reduce((s, k, i) => s + k * clases[i].ocupa, 0);
      const nota = ocupado / largo + (rnd ? rnd() * 0.08 : 0);
      if (!mejor || nota > mejor.nota) mejor = { largo, n, nota };
    }
    if (!mejor) return null; // solo cabía en un sobrante
    agregar(mejor.largo, false, mejor.n);
  }

  // Si lo que lleva una tira nueva cabe en una más corta, se usa la corta
  for (const b of barras) {
    if (b.sobrante) continue;
    const ocupado = cap(b.largo, false) - b.resto;
    const corta = Math.min(...largos.filter((l) => cap(l, false) >= ocupado));
    b.largo = corta;
    b.resto = cap(corta, false) - ocupado;
  }
  return { barras, libres };
};

const resolver = (clases: Clase[], largos: number[], sobrantes: number[], despunte: number, retazoMin: number, perdidaMin: number) => {
  // El último corte de la tira puede caer fuera de ella, por eso la capacidad crece en una pérdida
  const cap = (largo: number, sobrante: boolean) => largo - (sobrante ? 0 : despunte) + perdidaMin;
  const util = (b: Barra) => {
    const r = b.resto - perdidaMin;
    return r >= retazoMin ? r : 0;
  };
  const costo = (s: { barras: Barra[]; libres: number[] }) => {
    let comprado = 0;
    let merma = 0;
    let largos2 = 0;
    for (const b of s.barras) {
      const u = util(b);
      if (!b.sobrante) comprado += b.largo;
      merma += b.largo - u;
      largos2 += u * u;
    }
    for (const l of s.libres) largos2 += l * l;
    return [comprado, merma, -largos2];
  };
  const compara = (a: number[], b: number[]) => {
    for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] - b[i];
    return 0;
  };

  const demanda = clases.map((c) => c.total);
  const rnd = azar(20261216);
  let mejor = acomodar(clases, demanda, largos, sobrantes, cap, null);
  for (let i = 0; i < 40; i++) {
    const s = acomodar(clases, demanda, largos, sobrantes, cap, rnd);
    if (s && (!mejor || compara(costo(s), costo(mejor)) < 0)) mejor = s;
  }
  if (!mejor) return null;

  let actual = mejor;
  let cActual = costo(actual);
  const total = demanda.reduce((s, k) => s + k, 0);
  const vueltas = total > 400 ? 250 : 700;
  for (let v = 0; v < vueltas; v++) {
    const k = Math.min(actual.barras.length, 2 + Math.floor(rnd() * 3));
    // Se sacan k tiras; las que más desperdician tienen más probabilidad de salir
    const indices = actual.barras.map((b, i) => ({ i, p: rnd() * (0.3 + b.resto / b.largo) })).sort((a, b) => b.p - a.p);
    const fuera = new Set(indices.slice(0, k).map((x) => x.i));
    const parcial = clases.map(() => 0);
    const stock = actual.libres.slice();
    const quedan: Barra[] = [];
    actual.barras.forEach((b, i) => {
      if (!fuera.has(i)) return void quedan.push(b);
      b.n.forEach((c, j) => (parcial[j] += c));
      if (b.sobrante) stock.push(b.largo);
    });
    const r = acomodar(clases, parcial, largos, stock, cap, rnd);
    if (!r) continue;
    const s = { barras: [...quedan, ...r.barras], libres: r.libres };
    const c = costo(s);
    if (compara(c, cActual) <= 0) {
      actual = s;
      cActual = c;
    }
  }
  return actual.barras.map((b) => ({ ...b, resto: Math.max(0, b.resto - perdidaMin), util: util(b) > 0 }));
};

const positivo = (n: number) => Number.isFinite(n) && n > 0;
const mismo = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

export const planearCortes = (piezas: PiezaCorte[], cfg: ConfigCortes): PlanCortes => {
  const porGrupo = new Map<string, PiezaCorte[]>();
  for (const p of piezas) {
    const k = `${p.perfil}|${p.color}`;
    porGrupo.set(k, [...(porGrupo.get(k) ?? []), p]);
  }
  const largos = [...new Set(cfg.largos.filter(positivo).map((l) => Math.round(l * U)))].sort((a, b) => b - a);
  const despunte = Math.max(0, Math.round((cfg.despunte || 0) * U));
  const retazoMin = Math.max(1, Math.round((cfg.retazoMin || 0) * U));
  const disco = Math.max(0, cfg.disco || 0);

  const grupos: GrupoCortes[] = [];
  for (const lista of porGrupo.values()) {
    const { perfil, color } = lista[0];
    const sobrantes = cfg.sobrantes
      .filter((s) => positivo(s.largo) && s.cantidad > 0 && mismo(s.perfil, perfil) && mismo(s.color, color))
      .flatMap((s) => Array<number>(Math.min(999, Math.floor(s.cantidad))).fill(Math.round(s.largo * U)));
    const noCaben: PiezaCorte[] = [];

    let barras: ReturnType<typeof resolver> = null;
    let clases: Clase[] = [];
    let pendientes = lista;
    // Una pieza más larga que la tira nueva solo cabe en un sobrante: si no hay acomodo, se aparta y se reintenta
    while (pendientes.length) {
      const mapa = new Map<string, Clase>();
      for (const p of pendientes) {
        const ocupa = Math.round(p.largo * U) + perdidaPorCorte(disco, p.corte);
        const k = `${ocupa}|${p.corte}`;
        const c = mapa.get(k) ?? { ocupa, total: 0, piezas: [] };
        c.total += p.cantidad;
        for (let i = 0; i < p.cantidad; i++) c.piezas.push({ largo: p.largo, corte: p.corte, ventana: p.ventana, uso: p.uso });
        mapa.set(k, c);
      }
      clases = [...mapa.values()].sort((a, b) => b.ocupa - a.ocupa);
      const perdidaMin = Math.min(...pendientes.map((p) => perdidaPorCorte(disco, p.corte)));
      barras = resolver(clases, largos, sobrantes, despunte, retazoMin, perdidaMin);
      if (barras) break;
      const mayor = pendientes.reduce((m, p) => (p.largo > m.largo ? p : m));
      noCaben.push(mayor);
      pendientes = pendientes.filter((p) => p !== mayor);
    }

    const colas = clases.map((c) => c.piezas.slice());
    const tiras: Tira[] = [];
    for (const b of (barras ?? []).sort((a, z) => Number(z.sobrante) - Number(a.sobrante) || z.largo - a.largo || a.resto - z.resto)) {
      const cortes = b.n.flatMap((k, i) => colas[i].splice(0, k));
      const nueva: Tira = { largo: b.largo / U, sobrante: b.sobrante, cortes, resto: b.resto / U, restoUtil: b.util, repetir: 1 };
      const firma = (t: Tira) => JSON.stringify([t.largo, t.sobrante, t.cortes]);
      const igual = tiras.find((t) => firma(t) === firma(nueva));
      if (igual) igual.repetir++;
      else tiras.push(nueva);
    }

    const suma = (f: (t: Tira) => number) => tiras.reduce((s, t) => s + f(t) * t.repetir, 0);
    const enPiezas = suma((t) => t.cortes.reduce((s, c) => s + c.largo, 0));
    const enTiras = suma((t) => t.largo);
    const enRetazos = suma((t) => (t.restoUtil ? t.resto : 0));
    grupos.push({
      perfil,
      color,
      tiras,
      noCaben,
      comprar: largos
        .map((l) => ({ largo: l / U, cantidad: suma((t) => (!t.sobrante && t.largo === l / U ? 1 : 0)) }))
        .filter((c) => c.cantidad > 0),
      enPiezas,
      enTiras,
      enRetazos,
      merma: enTiras - enPiezas - enRetazos,
    });
  }

  grupos.sort((a, b) => a.perfil.localeCompare(b.perfil, 'es') || a.color.localeCompare(b.color, 'es'));
  const total = (f: (g: GrupoCortes) => number) => grupos.reduce((s, g) => s + f(g), 0);
  return {
    grupos,
    nuevas: total((g) => g.comprar.reduce((s, c) => s + c.cantidad, 0)),
    sobrantesUsados: total((g) => g.tiras.reduce((s, t) => s + (t.sobrante ? t.repetir : 0), 0)),
    enPiezas: total((g) => g.enPiezas),
    enTiras: total((g) => g.enTiras),
    enRetazos: total((g) => g.enRetazos),
    merma: total((g) => g.merma),
  };
};
