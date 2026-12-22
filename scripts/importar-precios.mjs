#!/usr/bin/env node
/**
 * Importa la lista de precios de perfiles del proveedor (Excel .xlsx) a src/assets/precios_aluminio.json.
 *
 *   npm run precios -- "ruta/a/la lista.xlsx"
 *
 * Lee todas las hojas. En cada una busca la fila de encabezados (la que empieza con CLAVE),
 * toma como sección cada fila que solo tiene texto en la columna A (p. ej. "CORREDIZA EUROALUM 2500")
 * y como perfil cada fila con clave y largo numéricos.
 *
 * El programa busca los perfiles por CLAVE, así que los nombres del proveedor pueden cambiar sin romper nada.
 * Al terminar muestra qué precios subieron o bajaron y qué claves aparecieron o desaparecieron.
 * Corre `npm test` después: falla si una clave que usa el cotizador ya no viene en la lista.
 *
 * No usa dependencias: el .xlsx es un zip con XML y se lee con zlib de Node.
 */
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { inflateRawSync } from 'node:zlib';

/** Columnas de color del Excel → color del cotizador. El orden es el del menú. Agrega aquí un color nuevo. */
const COLORES = [
  { columna: 'NEGRO', id: 'negro', nombre: 'Negro' },
  { columna: 'NEGRO PINTURA', id: 'negro_pintura', nombre: 'Negro pintura' },
  { columna: 'GRIS EUROPA', id: 'gris', nombre: 'Gris Europa' },
  { columna: 'BLANCO', id: 'blanco', nombre: 'Blanco' },
  { columna: 'NATURAL', id: 'natural', nombre: 'Natural' },
  { columna: 'MADERA', id: 'madera', nombre: 'Madera' },
  { columna: 'MADERA TEX', id: 'madera_tex', nombre: 'Madera Tex' },
];
const PROVEEDOR = 'Grupo Dialuc';

const SALIDA = join(dirname(fileURLToPath(import.meta.url)), '..', 'src', 'assets', 'precios_aluminio.json');

// ── Lectura del .xlsx ──
function leerZip(buf) {
  let eocd = buf.length - 22;
  while (eocd >= 0 && buf.readUInt32LE(eocd) !== 0x06054b50) eocd--;
  if (eocd < 0) throw new Error('No parece un archivo .xlsx');
  const total = buf.readUInt16LE(eocd + 10);
  let p = buf.readUInt32LE(eocd + 16);
  const archivos = new Map();
  for (let i = 0; i < total; i++) {
    const metodo = buf.readUInt16LE(p + 10);
    const tam = buf.readUInt32LE(p + 20);
    const lNombre = buf.readUInt16LE(p + 28);
    const lExtra = buf.readUInt16LE(p + 30);
    const lComent = buf.readUInt16LE(p + 32);
    const local = buf.readUInt32LE(p + 42);
    const nombre = buf.toString('utf8', p + 46, p + 46 + lNombre);
    const ini = local + 30 + buf.readUInt16LE(local + 26) + buf.readUInt16LE(local + 28);
    const datos = buf.subarray(ini, ini + tam);
    archivos.set(nombre, () => (metodo === 0 ? datos : inflateRawSync(datos)).toString('utf8'));
    p += 46 + lNombre + lExtra + lComent;
  }
  return archivos;
}

const xml = (s) =>
  s.replace(/&(lt|gt|quot|apos|amp|#\d+|#x[0-9a-f]+);/gi, (_, e) =>
    ({ lt: '<', gt: '>', quot: '"', apos: "'", amp: '&' })[e.toLowerCase()] ??
    String.fromCodePoint(e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10)),
  );
const textos = (s) => [...s.matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g)].map((m) => xml(m[1])).join('');

function leerLibro(ruta) {
  const zip = leerZip(readFileSync(ruta));
  const leer = (n) => zip.get(n)?.() ?? '';
  const compartidos = [...leer('xl/sharedStrings.xml').matchAll(/<si>([\s\S]*?)<\/si>/g)].map((m) => textos(m[1]));
  const rels = new Map([...leer('xl/_rels/workbook.xml.rels').matchAll(/<Relationship\b[^>]*>/g)].map((m) => [m[0].match(/Id="([^"]+)"/)[1], m[0].match(/Target="([^"]+)"/)[1]]));
  const hojas = [];
  for (const m of leer('xl/workbook.xml').matchAll(/<sheet\b[^>]*>/g)) {
    const nombre = xml(m[0].match(/name="([^"]*)"/)[1]);
    const destino = rels.get(m[0].match(/r:id="([^"]+)"/)[1]).replace(/^\/?(xl\/)?/, '');
    const filas = [];
    for (const f of leer(`xl/${destino}`).matchAll(/<row\b[^>]*?(?:\/>|>([\s\S]*?)<\/row>)/g)) {
      const fila = [];
      for (const c of (f[1] ?? '').matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
        const col = c[1].match(/r="([A-Z]+)/)[1].split('').reduce((n, l) => n * 26 + l.charCodeAt(0) - 64, 0) - 1;
        const tipo = c[1].match(/t="([^"]+)"/)?.[1];
        const v = c[2]?.match(/<v>([\s\S]*?)<\/v>/)?.[1];
        fila[col] = tipo === 's' ? compartidos[+v] : tipo === 'inlineStr' ? textos(c[2]) : tipo === 'str' ? xml(v ?? '') : v === undefined ? undefined : Number(v);
      }
      filas.push(fila);
    }
    hojas.push({ nombre, filas });
  }
  return hojas;
}

// ── Conversión ──
const limpio = (s) => String(s ?? '').replace(/\s+/g, ' ').trim();
const r2 = (n) => Math.round(n * 100) / 100;
const avisos = [];

function convertir(hojas) {
  const perfiles = new Map();
  for (const { nombre: hoja, filas } of hojas) {
    const iEnc = filas.findIndex((f) => limpio(f?.[0]).toUpperCase() === 'CLAVE');
    if (iEnc < 0) {
      avisos.push(`Hoja "${hoja}": sin fila de encabezados CLAVE; se omite.`);
      continue;
    }
    const enc = filas[iEnc].map((h) => limpio(h).toUpperCase());
    const col = (n) => enc.indexOf(n);
    for (const n of ['DESCRIPCIÓN', 'LONG']) if (col(n) < 0) throw new Error(`Hoja "${hoja}": falta la columna ${n}.`);
    const desconocidas = enc.slice(3).filter((h) => h && !COLORES.some((c) => c.columna === h));
    if (desconocidas.length) avisos.push(`Hoja "${hoja}": columnas sin color asignado (se ignoran): ${desconocidas.join(', ')}. Agrégalas en COLORES.`);
    const faltan = COLORES.filter((c) => col(c.columna) < 0);
    if (faltan.length) avisos.push(`Hoja "${hoja}": no trae ${faltan.map((c) => c.columna).join(', ')}.`);

    let seccion = hoja;
    for (const f of filas.slice(iEnc + 1)) {
      if (!f) continue;
      const clave = f[0];
      const largo = f[col('LONG')];
      if (typeof clave === 'string' && limpio(clave) && largo === undefined) {
        seccion = limpio(clave);
        continue;
      }
      if (typeof clave !== 'number' || typeof largo !== 'number') continue;
      const precios = {};
      for (const c of COLORES) {
        const v = f[col(c.columna)];
        if (typeof v === 'number' && v > 0) precios[c.id] = r2(v);
      }
      const nuevo = { clave, nombre: limpio(f[col('DESCRIPCIÓN')]), medida: r2(largo * 100), secciones: [`${hoja} · ${seccion}`], precios };
      const previo = perfiles.get(clave);
      if (!previo) perfiles.set(clave, nuevo);
      else {
        if (JSON.stringify(previo.precios) !== JSON.stringify(precios) || previo.medida !== nuevo.medida)
          avisos.push(`Clave ${clave} repetida con otro precio o largo ("${previo.nombre}" y "${nuevo.nombre}"); se queda la primera.`);
        if (!previo.secciones.includes(nuevo.secciones[0])) previo.secciones.push(nuevo.secciones[0]);
      }
    }
  }
  return [...perfiles.values()];
}

/** Un perfil por línea: los cambios de precio se ven claros en git. */
function formatear(datos) {
  const { perfiles, ...resto } = datos;
  const cab = JSON.stringify(resto, null, 2).slice(0, -2);
  return `${cab},\n  "perfiles": [\n${perfiles.map((p) => `    ${JSON.stringify(p)}`).join(',\n')}\n  ]\n}\n`;
}

function comparar(antes, despues) {
  if (!Array.isArray(antes?.perfiles)) return console.log('El JSON anterior tenía otro formato; no se comparan precios.');
  const a = new Map(antes.perfiles.map((p) => [p.clave, p]));
  const d = new Map(despues.map((p) => [p.clave, p]));
  const nuevas = despues.filter((p) => !a.has(p.clave));
  const quitadas = antes.perfiles.filter((p) => !d.has(p.clave));
  let suben = 0;
  let bajan = 0;
  for (const p of despues) {
    const v = a.get(p.clave);
    if (!v) continue;
    for (const [c, precio] of Object.entries(p.precios)) {
      if (v.precios[c] === undefined) continue;
      if (precio > v.precios[c]) suben++;
      if (precio < v.precios[c]) bajan++;
    }
  }
  console.log(`Precios que suben: ${suben}. Que bajan: ${bajan}.`);
  if (nuevas.length) console.log(`Claves nuevas (${nuevas.length}): ${nuevas.map((p) => p.clave).join(', ')}`);
  if (quitadas.length) console.log(`Claves que ya no vienen (${quitadas.length}): ${quitadas.map((p) => `${p.clave} ${p.nombre}`).join('; ')}`);
}

const ruta = process.argv[2];
if (!ruta || !existsSync(ruta)) {
  console.error('Uso: npm run precios -- "ruta/a/la lista.xlsx"');
  process.exit(1);
}
const perfiles = convertir(leerLibro(ruta));
if (!perfiles.length) throw new Error('No se encontró ningún perfil en el archivo.');
const antes = existsSync(SALIDA) ? JSON.parse(readFileSync(SALIDA, 'utf8')) : null;
const datos = {
  proveedor: PROVEEDOR,
  archivo: basename(ruta),
  importado: new Date().toISOString().slice(0, 10),
  colores: COLORES.map(({ id, nombre }) => ({ id, nombre })),
  perfiles,
};
writeFileSync(SALIDA, formatear(datos));
for (const a of avisos) console.warn(`Aviso: ${a}`);
console.log(`${perfiles.length} perfiles guardados en src/assets/precios_aluminio.json.`);
comparar(antes, perfiles);
console.log('Ahora corre: npm test');
