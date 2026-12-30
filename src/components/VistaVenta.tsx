import { useEffect, useMemo, useState } from 'react';
import { costoCompra, costosConTiras } from '../pricing/compra';
import { CONFIG_CORTES } from '../pricing/cortes';
import { desglosarObra } from '../pricing/obra';
import { getTipo, partesProducto } from '../pricing/catalog';
import { calcularVenta, CONDICIONES_INICIALES, ventaInicial, type AjusteVenta } from '../pricing/venta';
import { formatoMedida, formatoMoneda, type CotizacionApi } from '../state/useCotizacion';
import { DibujoVentana } from './DibujoVentana';
import { CostoCompraResumen } from './CostoCompra';
import { HojaCotizacion } from './HojaCotizacion';
import { usePlan } from './usePlan';

interface Props {
  api: CotizacionApi;
  onVolver: () => void;
}

/** Campo numérico que deja borrar mientras se escribe y guarda solo valores válidos. */
function Numero({ valor, onCambiar, etiqueta, min, max, paso = 'any', className }: { valor: number; onCambiar: (n: number) => void; etiqueta: string; min?: number; max?: number; paso?: string; className?: string }) {
  const [texto, setTexto] = useState(String(valor));
  useEffect(() => setTexto((t) => (parseFloat(t) === valor ? t : String(valor))), [valor]);
  return (
    <input
      className={className}
      type="number"
      inputMode="decimal"
      step={paso}
      min={min}
      max={max}
      aria-label={etiqueta}
      value={texto}
      onChange={(e) => {
        setTexto(e.target.value);
        const n = parseFloat(e.target.value);
        if (Number.isFinite(n) && (min === undefined || n >= min) && (max === undefined || n <= max)) onCambiar(n);
      }}
      onBlur={() => setTexto(String(valor))}
    />
  );
}

const pct = (n: number | null) => (n === null ? '—' : `${n.toFixed(1)}%`);

const imprimir = (titulo: string) => {
  const previo = document.title;
  document.title = titulo;
  window.addEventListener('afterprint', () => (document.title = previo), { once: true });
  window.print();
};

export function VistaVenta({ api, onVolver }: Props) {
  const { actual, asegurarFolio, actualizarVenta, ajustarVenta } = api;
  useEffect(() => asegurarFolio(), [asegurarFolio]);
  const venta = { ...ventaInicial(), ...actual.venta };
  const todas = useMemo(() => new Set(actual.items.map((i) => i.id)), [actual.items]);
  const desglose = useMemo(() => desglosarObra(actual.items, todas), [actual.items, todas]);
  const plan = usePlan(desglose.piezas, actual.cortes ?? CONFIG_CORTES);
  const compra = useMemo(() => (plan ? costoCompra(desglose, plan) : null), [desglose, plan]);
  // Cobrar en tiras enteras: plan sin sobrantes de inventario (todo el aluminio como nuevo)
  const cortes = actual.cortes ?? CONFIG_CORTES;
  const conInventario = cortes.sobrantes.length > 0;
  const tiras = venta.costoBase === 'tiras';
  const cortesNuevos = useMemo(() => ({ ...cortes, sobrantes: [] }), [cortes]);
  const planNuevo = usePlan(desglose.piezas, cortesNuevos, tiras && conInventario);
  const compraNueva = useMemo(() => {
    if (!tiras) return null;
    if (!conInventario) return compra;
    return planNuevo ? costoCompra(desglose, planNuevo) : null;
  }, [tiras, conInventario, compra, planNuevo, desglose]);
  const calculando = tiras && !compraNueva;
  const items = useMemo(() => (compraNueva ? costosConTiras(actual.items, compraNueva) : actual.items), [compraNueva, actual.items]);
  const totales = calcularVenta(items, venta);
  const costoUsado = actual.items.reduce((s, i) => s + i.precioUnitario * i.cantidad, 0);
  const conPendientes = actual.items.filter((i) => i.pendientes > 0).length;
  const ajustados = Object.keys(venta.ajustes).filter((id) => actual.items.some((i) => i.id === id)).length;

  const cambiarModo = (itemId: string, modo: AjusteVenta['modo'], costo: number, unitario: number) => {
    if (modo === 'general') ajustarVenta(itemId, { modo });
    // Al cambiar de modo se conserva el precio que ya tenía
    else if (modo === 'porcentaje') ajustarVenta(itemId, { modo, valor: costo > 0 ? Math.round((unitario / costo - 1) * 10000) / 100 : venta.utilidad });
    else ajustarVenta(itemId, { modo, precio: unitario });
  };

  return (
    <section>
      <div className="no-print">
        <div className="barra">
          <h2 className="titulo-obra">Precios de venta{actual.nombre ? `: ${actual.nombre}` : ''}</h2>
          <span className="espacio" />
          <button className="btn" onClick={onVolver}>
            Volver
          </button>
          <button className="btn btn-primario" disabled={calculando} title={calculando ? 'Calculando el costo con tiras enteras…' : undefined} onClick={() => imprimir(`Cotización ${venta.folio}${actual.nombre ? ` - ${actual.nombre}` : ''}`)}>
            Imprimir / PDF
          </button>
        </div>

        {conPendientes > 0 && (
          <p className="aviso">
            {conPendientes} producto(s) tienen piezas con precio pendiente: su costo está incompleto.{' '}
            <button className="link" onClick={api.recalcular}>
              Recalcular precios
            </button>
          </p>
        )}

        <div className="venta-config">
          <label>
            Costo sobre el que se cobra
            <select aria-label="Costo sobre el que se cobra" value={venta.costoBase} onChange={(e) => actualizarVenta({ costoBase: e.target.value as 'usado' | 'tiras' })}>
              <option value="usado">Material usado (por centímetro)</option>
              <option value="tiras">Tiras enteras, todo nuevo</option>
            </select>
          </label>
          <label>
            Utilidad general sobre el costo (%)
            <Numero etiqueta="Utilidad general" valor={venta.utilidad} min={-100} max={1000} onCambiar={(utilidad) => actualizarVenta({ utilidad })} />
          </label>
          <label>
            Extra oculto: mano de obra, operación… ($)
            <Numero etiqueta="Extra oculto" valor={venta.extra} min={0} onCambiar={(extra) => actualizarVenta({ extra })} />
          </label>
          <label>
            Descuento a la obra
            <span className="venta-descuento">
              <select
                aria-label="Tipo de descuento"
                value={venta.descuento.modo}
                onChange={(e) => actualizarVenta({ descuento: { modo: e.target.value as 'porcentaje' | 'monto', valor: 0 } })}
              >
                <option value="porcentaje">%</option>
                <option value="monto">$</option>
              </select>
              <Numero
                etiqueta="Valor del descuento"
                valor={venta.descuento.valor}
                min={0}
                max={venta.descuento.modo === 'porcentaje' ? 100 : undefined}
                onCambiar={(valor) => actualizarVenta({ descuento: { ...venta.descuento, valor } })}
              />
            </span>
          </label>
          <label>
            Folio
            <input value={venta.folio} onChange={(e) => actualizarVenta({ folio: e.target.value })} />
          </label>
          <label>
            Vigencia (días)
            <Numero etiqueta="Vigencia en días" valor={venta.vigenciaDias} min={0} max={365} paso="1" onCambiar={(vigenciaDias) => actualizarVenta({ vigenciaDias: Math.round(vigenciaDias) })} />
          </label>
          <label className="label-check venta-iva">
            <input type="checkbox" checked={venta.iva} onChange={(e) => actualizarVenta({ iva: e.target.checked })} />
            Agregar IVA (16%)
          </label>
        </div>

        {tiras && (
          <p className="muted small venta-nota">
            {compraNueva
              ? `Costo con todo el aluminio en tiras enteras nuevas${conInventario ? ' (sin usar sobrantes del inventario)' : ''}: ${formatoMoneda(compraNueva.merma)} de merma repartida según el aluminio de cada ventana. Las de precio fijo no cambian.`
              : 'Calculando el costo con tiras enteras…'}
            {compraNueva?.incompleto && ' Hay perfiles sin precio: el costo está incompleto.'}
          </p>
        )}

        {venta.extra > 0 && (
          <p className={totales.piezasConExtra > 0 ? 'muted small venta-nota' : 'aviso'}>
            {totales.piezasConExtra > 0
              ? `El extra de ${formatoMoneda(venta.extra)} se reparte entre ${totales.piezasConExtra} pieza(s) sin precio fijo: ${formatoMoneda(venta.extra / totales.piezasConExtra)} por pieza, sumado al costo antes de la utilidad. No se ve por separado en el PDF.`
              : 'Todas las ventanas tienen precio fijo: el extra no se reparte en ninguna.'}
          </p>
        )}

        <div className="tabla-scroll">
          <table className="tabla venta-tabla">
            <thead>
              <tr>
                <th>Clave</th>
                <th>Producto</th>
                <th className="num">Pzas</th>
                <th className="num">Costo c/u</th>
                <th>Precio</th>
                <th className="num">Venta c/u</th>
                <th className="num">Utilidad</th>
                <th className="num">Importe</th>
              </tr>
            </thead>
            <tbody>
              {actual.items.map((i, n) => {
                const l = totales.lineas[n];
                const ajuste = venta.ajustes[i.id] ?? { modo: 'general' as const };
                const tipo = getTipo(i.tipoId);
                const p = tipo && partesProducto(tipo, { ...i.datos, width: i.width, height: i.height });
                return (
                  <tr key={i.id} className={ajuste.modo !== 'general' ? 'venta-ajustada' : undefined}>
                    <td>
                      <strong>V{n + 1}</strong>
                    </td>
                    <td>
                      <div className="venta-producto">
                        <DibujoVentana tipoId={i.tipoId} width={i.width} height={i.height} datos={i.datos} ancho={64} alto={48} />
                        <span title={i.nombre}>
                          {p ? `${p.titulo} · ${p.serie}` : i.nombre}
                          <small className="muted venta-sub">{[p?.color, p?.cristal, p?.mosquitero, p?.duo].filter(Boolean).join(' · ')}</small>
                          <small className="muted venta-sub">
                            {formatoMedida(i.width)} × {formatoMedida(i.height)}
                            {i.ubicacion && ` · ${i.ubicacion}`}
                          </small>
                        </span>
                      </div>
                    </td>
                    <td className="num">{i.cantidad}</td>
                    <td className="num">
                      {formatoMoneda(l.costo + l.extra)}
                      {l.extra > 0 && <small className="muted venta-sub">incluye {formatoMoneda(l.extra)} de mano de obra</small>}
                      {i.pendientes > 0 && <span className="badge">pendiente</span>}
                    </td>
                    <td>
                      <div className="venta-ajuste">
                        <select
                          aria-label={`Cómo se calcula el precio de V${n + 1}`}
                          value={ajuste.modo}
                          onChange={(e) => cambiarModo(i.id, e.target.value as AjusteVenta['modo'], l.costo + l.extra, l.unitario)}
                        >
                          <option value="general">Utilidad general</option>
                          <option value="porcentaje">% propio</option>
                          <option value="fijo">Precio fijo</option>
                        </select>
                        {ajuste.modo === 'porcentaje' && (
                          <Numero className="venta-valor" etiqueta={`% propio de V${n + 1}`} valor={ajuste.valor} min={-100} max={1000} onCambiar={(valor) => ajustarVenta(i.id, { modo: 'porcentaje', valor })} />
                        )}
                        {ajuste.modo === 'fijo' && (
                          <Numero className="venta-valor" etiqueta={`Precio fijo de V${n + 1}`} valor={ajuste.precio} min={0} onCambiar={(precio) => ajustarVenta(i.id, { modo: 'fijo', precio })} />
                        )}
                      </div>
                    </td>
                    <td className="num">
                      <strong>{formatoMoneda(l.unitario)}</strong>
                    </td>
                    <td className={`num ${l.utilidadReal !== null && l.utilidadReal < 0 ? 'texto-rojo' : ''}`}>{pct(l.utilidadReal)}</td>
                    <td className="num">{formatoMoneda(l.importe)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {ajustados > 0 && <p className="muted small">{ajustados} producto(s) con precio propio: no cambian con la utilidad general (el % propio sí sigue al costo).</p>}

        <dl className="resumen-plan venta-resumen">
          <div>
            <dt>Costo de material{tiras ? ' (tiras enteras)' : ''}</dt>
            <dd>{formatoMoneda(totales.costo)}</dd>
            {totales.extra > 0 && <small className="muted">+ {formatoMoneda(totales.extra)} de mano de obra (extra oculto)</small>}
          </div>
          <div>
            <dt>Utilidad{totales.descuento > 0 ? ' (ya con descuento)' : ''}</dt>
            <dd className={totales.utilidad < 0 ? 'texto-rojo' : undefined}>
              {formatoMoneda(totales.utilidad)} <small>{pct(totales.utilidadReal)}</small>
            </dd>
          </div>
          <div>
            <dt>Subtotal</dt>
            <dd>{formatoMoneda(totales.subtotal)}</dd>
            {totales.descuento > 0 && (
              <small className="texto-verde">
                − {formatoMoneda(totales.descuento)} de descuento{venta.descuento.modo === 'porcentaje' ? ` (${venta.descuento.valor}%)` : ''}
              </small>
            )}
          </div>
          <div>
            <dt>Total a cotizar</dt>
            <dd>{formatoMoneda(totales.total)}</dd>
            <small className="muted">{venta.iva ? `incluye IVA ${formatoMoneda(totales.iva)}` : 'sin IVA'}</small>
          </div>
        </dl>

        <details className="venta-compra">
          <summary>
            Costo comprando tiras enteras: <strong>{compra ? formatoMoneda(compra.totalCompra) : 'calculando…'}</strong>
            {compra && compra.merma > 0 && <span className="muted"> ({formatoMoneda(compra.merma)} de merma en perfiles)</span>}
            <span className="muted small"> · {tiras && conInventario ? 'usando los sobrantes del inventario' : 'solo informativo'}, no sale en el PDF</span>
          </summary>
          <CostoCompraResumen c={compra} titulo="Detalle" />
          {compra && Math.abs(compra.totalLineal - costoUsado) >= 1 && (
            <p className="aviso">
              Este detalle usa los precios actuales y la cotización se calculó con otros ({formatoMoneda(costoUsado)}). Usa «Recalcular precios» para igualarlos.
            </p>
          )}
        </details>

        <fieldset>
          <legend>Final de la cotización</legend>
          <label>
            Condiciones
            <textarea className="venta-condiciones" value={venta.condiciones} onChange={(e) => actualizarVenta({ condiciones: e.target.value })} rows={16} />
          </label>
          <p className="muted small">Una línea en MAYÚSCULAS sale como título y una que empieza con "-" como viñeta.</p>
          <div className="fila-agregar">
            <label>
              Firma
              <input value={venta.firma} onChange={(e) => actualizarVenta({ firma: e.target.value })} />
            </label>
            <button className="btn" onClick={() => window.confirm('¿Regresar las condiciones al texto original?') && actualizarVenta({ condiciones: CONDICIONES_INICIALES })} disabled={venta.condiciones === CONDICIONES_INICIALES}>
              Restaurar texto original
            </button>
          </div>
        </fieldset>
      </div>

      <HojaCotizacion obra={actual} venta={venta} totales={totales} />
    </section>
  );
}
