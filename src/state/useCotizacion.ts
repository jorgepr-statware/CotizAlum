/**
 * Estado de la cotización. Se guarda en localStorage del navegador:
 *  - cotizalum.actual     -> cotización en curso (se guarda sola en cada cambio)
 *  - cotizalum.guardadas  -> cotizaciones guardadas con nombre
 *  - cotizalum.recordados -> últimas selecciones (color, vidrio, grosor)
 *  - cotizalum.folio      -> último folio usado ({ anio, n })
 */
import { useCallback, useEffect, useState } from 'react';
import { calcularPrecio, getTipo, nombreProducto } from '../pricing/catalog';
import type { ConfigCortes } from '../pricing/cortes';
import { formatoFolio, ventaInicial, type AjusteVenta, type ConfigVenta } from '../pricing/venta';
import type { Categoria, DatosProducto } from '../pricing/types';

export interface ItemCotizacion {
  id: string;
  tipoId: string;
  categoria: Categoria;
  nombre: string;
  width: number;
  height: number;
  cantidad: number;
  datos: Record<string, unknown>;
  /** Dónde va: "Cocina", "Sala 3"… Opcional. */
  ubicacion?: string;
  precioUnitario: number;
  /** Cantidad de piezas con precio pendiente (=1) usadas en el cálculo. */
  /** Avisos del cálculo (ej. fórmula pendiente). */
  avisos?: string[];
  pendientes: number;
}

/** Una cotización con nombre es una obra. */
export interface Cotizacion {
  id: string;
  /** Nombre de la obra. */
  nombre: string;
  cliente: string;
  notas: string;
  fecha: string;
  items: ItemCotizacion[];
  /** Tiras, pérdidas y sobrantes capturados para el plan de cortes de esta obra. */
  cortes?: ConfigCortes;
  /** Utilidad, ajustes por ventana, IVA, folio y textos de la cotización impresa. */
  venta?: ConfigVenta;
}

const K_ACTUAL = 'cotizalum.actual';
const K_GUARDADAS = 'cotizalum.guardadas';
const K_RECORDADOS = 'cotizalum.recordados';
const K_FOLIO = 'cotizalum.folio';

const leer = <T,>(k: string, def: T): T => {
  try {
    const raw = localStorage.getItem(k);
    return raw ? (JSON.parse(raw) as T) : def;
  } catch {
    return def;
  }
};
const escribir = (k: string, v: unknown) => {
  try {
    localStorage.setItem(k, JSON.stringify(v));
  } catch {
    /* almacenamiento lleno o bloqueado: se ignora */
  }
};

export const nuevoId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

export const cotizacionVacia = (): Cotizacion => ({
  id: nuevoId(),
  nombre: '',
  cliente: '',
  notas: '',
  fecha: new Date().toISOString(),
  items: [],
});

/** Construye un item calculando nombre y precio. Devuelve errores si el cálculo no es válido. */
export const construirItem = (
  tipoId: string,
  width: number,
  height: number,
  cantidad: number,
  datos: Record<string, unknown>,
  id = nuevoId(),
  ubicacion = '',
): { item?: ItemCotizacion; errores: string[] } => {
  const tipo = getTipo(tipoId);
  if (!tipo) return { errores: ['Tipo de producto no encontrado.'] };
  const d: DatosProducto = { ...datos, width, height };
  const r = calcularPrecio(tipo, d);
  if (r.errores.length) return { errores: r.errores };
  return {
    errores: [],
    item: {
      id,
      tipoId,
      categoria: tipo.categoriaDe?.(d) ?? tipo.categoria,
      nombre: nombreProducto(tipo, d),
      width,
      height,
      cantidad,
      datos,
      ...(ubicacion ? { ubicacion } : {}),
      precioUnitario: r.total,
      pendientes: r.lineas.filter((l) => l.estado !== 'ok').length,
      ...(r.avisos ? { avisos: r.avisos } : {}),
    },
  };
};

export function useCotizacion() {
  const [actual, setActual] = useState<Cotizacion>(() => leer(K_ACTUAL, cotizacionVacia()));
  const [guardadas, setGuardadas] = useState<Cotizacion[]>(() => leer(K_GUARDADAS, []));
  const [recordados, setRecordados] = useState<Record<string, unknown>>(() => leer(K_RECORDADOS, {}));

  useEffect(() => {
    escribir(K_ACTUAL, actual);
  }, [actual]);
  useEffect(() => {
    escribir(K_GUARDADAS, guardadas);
  }, [guardadas]);
  useEffect(() => {
    escribir(K_RECORDADOS, recordados);
  }, [recordados]);

  const actualizar = useCallback((cambios: Partial<Cotizacion>) => setActual((c) => ({ ...c, ...cambios })), []);

  const guardarItem = useCallback((item: ItemCotizacion) => {
    setActual((c) => {
      const existe = c.items.some((i) => i.id === item.id);
      if (existe) return { ...c, items: c.items.map((i) => (i.id === item.id ? item : i)) };
      // Si ya hay uno idéntico, se suma la cantidad
      const igual = c.items.find(
        (i) =>
          i.tipoId === item.tipoId &&
          i.width === item.width &&
          i.height === item.height &&
          (i.ubicacion ?? '') === (item.ubicacion ?? '') &&
          JSON.stringify(i.datos) === JSON.stringify(item.datos),
      );
      if (igual) return { ...c, items: c.items.map((i) => (i === igual ? { ...i, cantidad: i.cantidad + item.cantidad } : i)) };
      return { ...c, items: [...c.items, item] };
    });
  }, []);

  const eliminarItem = useCallback((id: string) => setActual((c) => ({ ...c, items: c.items.filter((i) => i.id !== id) })), []);

  const duplicarItem = useCallback(
    (id: string) =>
      setActual((c) => {
        const idx = c.items.findIndex((i) => i.id === id);
        if (idx < 0) return c;
        const items = [...c.items];
        items.splice(idx + 1, 0, { ...c.items[idx], id: nuevoId() });
        return { ...c, items };
      }),
    [],
  );

  const cambiarCantidad = useCallback(
    (id: string, cantidad: number) =>
      setActual((c) => ({ ...c, items: c.items.map((i) => (i.id === id ? { ...i, cantidad: Math.max(1, cantidad) } : i)) })),
    [],
  );

  /** Recalcula todos los precios con las listas de precios actuales. */
  const recalcular = useCallback(() => {
    setActual((c) => ({
      ...c,
      items: c.items.map((i) => construirItem(i.tipoId, i.width, i.height, i.cantidad, i.datos, i.id, i.ubicacion).item ?? i),
    }));
  }, []);

  const recordar = useCallback((valores: Record<string, unknown>) => setRecordados((r) => ({ ...r, ...valores })), []);

  const guardar = useCallback(
    (nombre: string) => {
      const c = { ...actual, nombre, fecha: new Date().toISOString() };
      setActual(c);
      setGuardadas((g) => [c, ...g.filter((x) => x.id !== c.id)]);
    },
    [actual],
  );

  /** Guarda la configuración de cortes en la obra, esté abierta, guardada o ambas. */
  const guardarCortes = useCallback((id: string, cortes: ConfigCortes) => {
    const poner = (c: Cotizacion) => (c.id === id ? { ...c, cortes } : c);
    setActual(poner);
    setGuardadas((g) => g.map(poner));
  }, []);

  const actualizarVenta = useCallback(
    (cambios: Partial<ConfigVenta>) => setActual((c) => ({ ...c, venta: { ...ventaInicial(), ...c.venta, ...cambios } })),
    [],
  );

  const ajustarVenta = useCallback(
    (itemId: string, ajuste: AjusteVenta) =>
      setActual((c) => {
        const v = { ...ventaInicial(), ...c.venta };
        const ajustes = { ...v.ajustes };
        if (ajuste.modo === 'general') delete ajustes[itemId];
        else ajustes[itemId] = ajuste;
        return { ...c, venta: { ...v, ajustes } };
      }),
    [],
  );

  /** Da folio consecutivo a la cotización si aún no tiene (COT-2026-001, 002…; reinicia cada año). */
  const asegurarFolio = useCallback(() => {
    setActual((c) => {
      if (c.venta?.folio) return c;
      const anio = new Date().getFullYear();
      const ultimo = leer<{ anio: number; n: number }>(K_FOLIO, { anio, n: 0 });
      const n = ultimo.anio === anio ? ultimo.n + 1 : 1;
      escribir(K_FOLIO, { anio, n });
      return { ...c, venta: { ...ventaInicial(), ...c.venta, folio: formatoFolio(anio, n) } };
    });
  }, []);

  const guardada = guardadas.find((g) => g.id === actual.id);
  const contenido = (c: Cotizacion) => JSON.stringify([c.nombre, c.cliente, c.notas, c.items, c.venta ?? null]);
  const sinGuardar = actual.items.length > 0 && (!guardada || contenido(guardada) !== contenido(actual));

  const abrir = useCallback((c: Cotizacion) => setActual(c), []);
  const borrarGuardada = useCallback((id: string) => setGuardadas((g) => g.filter((x) => x.id !== id)), []);
  const nueva = useCallback(() => setActual(cotizacionVacia()), []);

  return {
    actual,
    guardadas,
    sinGuardar,
    recordados,
    actualizar,
    guardarItem,
    eliminarItem,
    duplicarItem,
    cambiarCantidad,
    recalcular,
    recordar,
    guardar,
    guardarCortes,
    actualizarVenta,
    ajustarVenta,
    asegurarFolio,
    abrir,
    borrarGuardada,
    nueva,
  };
}

export type CotizacionApi = ReturnType<typeof useCotizacion>;

export const formatoMoneda = (n: number) =>
  n.toLocaleString('es-MX', { style: 'currency', currency: 'MXN', minimumFractionDigits: 2 });

export const formatoMedida = (cm: number) => `${(cm / 100).toFixed(2)} m`;
