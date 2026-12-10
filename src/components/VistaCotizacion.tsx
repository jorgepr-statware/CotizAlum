import { useState } from 'react';
import { getTipo } from '../pricing/catalog';
import { formatoMedida, formatoMoneda, type CotizacionApi } from '../state/useCotizacion';
import { IconoProducto } from './IconoProducto';

interface Props {
  api: CotizacionApi;
  onAgregar: () => void;
  onEditar: (itemId: string) => void;
}

export function VistaCotizacion({ api, onAgregar, onEditar }: Props) {
  const { actual } = api;
  const [verGuardadas, setVerGuardadas] = useState(false);
  const total = actual.items.reduce((s, i) => s + i.precioUnitario * i.cantidad, 0);
  const piezas = actual.items.reduce((s, i) => s + i.cantidad, 0);
  const conPendientes = actual.items.filter((i) => i.pendientes > 0).length;

  const guardar = () => {
    const nombre = window.prompt('Nombre de la cotización', actual.nombre || actual.cliente || '');
    if (nombre && nombre.trim()) api.guardar(nombre.trim());
  };

  const nueva = () => {
    if (actual.items.length === 0 || window.confirm('¿Empezar una cotización nueva? Lo que no hayas guardado se perderá.')) api.nueva();
  };

  return (
    <>
      <section className="no-print">
        <div className="cabecera-cot">
          <label>
            Cliente
            <input value={actual.cliente} onChange={(e) => api.actualizar({ cliente: e.target.value })} placeholder="Nombre del cliente" />
          </label>
          <label>
            Notas
            <input value={actual.notas} onChange={(e) => api.actualizar({ notas: e.target.value })} placeholder="Opcional: obra, condiciones, vigencia…" />
          </label>
        </div>

        <div className="barra">
          <button className="btn btn-primario" onClick={onAgregar}>
            + Agregar producto
          </button>
          <span className="espacio" />
          <button className="btn" onClick={guardar} disabled={actual.items.length === 0}>
            Guardar
          </button>
          <button className="btn" onClick={() => setVerGuardadas(true)}>
            Guardadas ({api.guardadas.length})
          </button>
          <button className="btn" onClick={() => window.print()} disabled={actual.items.length === 0}>
            Imprimir / PDF
          </button>
          <button className="btn" onClick={nueva}>
            Nueva
          </button>
        </div>

        {actual.items.length === 0 ? (
          <div className="vacio">
            <p>La cotización está vacía.</p>
            <button className="btn btn-primario" onClick={onAgregar}>
              Agregar el primer producto
            </button>
          </div>
        ) : (
          <ul className="lista-items">
            {actual.items.map((i) => {
              const tipo = getTipo(i.tipoId);
              return (
                <li key={i.id} className="item">
                  <span className="item-icono">{tipo && <IconoProducto icono={tipo.icono} size={48} />}</span>
                  <div className="item-info">
                    <strong>{i.nombre}</strong>
                    <span className="muted">
                      {formatoMedida(i.width)} × {formatoMedida(i.height)} · {formatoMoneda(i.precioUnitario)} c/u
                    </span>
                    {i.pendientes > 0 && <span className="badge">{i.pendientes} precio(s) pendiente(s)</span>}
                  </div>
                  <div className="item-cant">
                    <button onClick={() => api.cambiarCantidad(i.id, i.cantidad - 1)} disabled={i.cantidad <= 1} aria-label="Menos">
                      −
                    </button>
                    <span>{i.cantidad}</span>
                    <button onClick={() => api.cambiarCantidad(i.id, i.cantidad + 1)} aria-label="Más">
                      +
                    </button>
                  </div>
                  <strong className="item-total">{formatoMoneda(i.precioUnitario * i.cantidad)}</strong>
                  <div className="item-acciones">
                    <button className="link" onClick={() => onEditar(i.id)}>
                      Editar
                    </button>
                    <button className="link" onClick={() => api.duplicarItem(i.id)}>
                      Duplicar
                    </button>
                    <button className="link link-rojo" onClick={() => window.confirm('¿Eliminar este producto?') && api.eliminarItem(i.id)}>
                      Eliminar
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}

        {actual.items.length > 0 && (
          <div className="totales">
            <div>
              <span className="muted">{piezas} pieza(s)</span>
              {conPendientes > 0 && (
                <span className="aviso-inline">
                  {conPendientes} producto(s) usan precios pendientes.{' '}
                  <button className="link" onClick={api.recalcular} title="Vuelve a calcular con los precios actuales de los JSON">
                    Recalcular precios
                  </button>
                </span>
              )}
            </div>
            <div className="total">
              Total <strong>{formatoMoneda(total)}</strong>
            </div>
          </div>
        )}
      </section>

      {verGuardadas && (
        <div className="modal-fondo no-print" onClick={() => setVerGuardadas(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Cotizaciones guardadas">
            <h2>Cotizaciones guardadas</h2>
            {api.guardadas.length === 0 ? (
              <p className="muted">Aún no hay cotizaciones guardadas en este navegador.</p>
            ) : (
              <ul className="lista-guardadas">
                {api.guardadas.map((c) => (
                  <li key={c.id}>
                    <div>
                      <strong>{c.nombre}</strong>
                      <span className="muted">
                        {new Date(c.fecha).toLocaleDateString('es-MX')} · {c.items.length} producto(s) ·{' '}
                        {formatoMoneda(c.items.reduce((s, i) => s + i.precioUnitario * i.cantidad, 0))}
                      </span>
                    </div>
                    <button
                      className="btn"
                      onClick={() => {
                        if (actual.items.length === 0 || window.confirm(`¿Abrir "${c.nombre}"? Se reemplaza la cotización actual.`)) {
                          api.abrir(c);
                          setVerGuardadas(false);
                        }
                      }}
                    >
                      Abrir
                    </button>
                    <button className="link link-rojo" onClick={() => window.confirm(`¿Eliminar "${c.nombre}"?`) && api.borrarGuardada(c.id)}>
                      Eliminar
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <p className="muted small">Las cotizaciones se guardan en este navegador; no se comparten entre dispositivos.</p>
            <div className="acciones">
              <button className="btn" onClick={() => setVerGuardadas(false)}>
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}

      <HojaImpresion api={api} total={total} />
    </>
  );
}

/** Versión imprimible (solo visible al imprimir / guardar como PDF). */
function HojaImpresion({ api, total }: { api: CotizacionApi; total: number }) {
  const { actual } = api;
  return (
    <section className="print-only hoja">
      <header>
        <h1>Cotización</h1>
        <div>
          <div>Fecha: {new Date().toLocaleDateString('es-MX', { dateStyle: 'long' })}</div>
          {actual.cliente && <div>Cliente: {actual.cliente}</div>}
        </div>
      </header>
      <table>
        <thead>
          <tr>
            <th>#</th>
            <th>Descripción</th>
            <th>Medidas</th>
            <th className="num">Cant.</th>
            <th className="num">P. unitario</th>
            <th className="num">Importe</th>
          </tr>
        </thead>
        <tbody>
          {actual.items.map((i, n) => (
            <tr key={i.id}>
              <td>{n + 1}</td>
              <td>{i.nombre}</td>
              <td>
                {formatoMedida(i.width)} × {formatoMedida(i.height)}
              </td>
              <td className="num">{i.cantidad}</td>
              <td className="num">{formatoMoneda(i.precioUnitario)}</td>
              <td className="num">{formatoMoneda(i.precioUnitario * i.cantidad)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <td colSpan={5} className="num">
              Total
            </td>
            <td className="num">
              <strong>{formatoMoneda(total)}</strong>
            </td>
          </tr>
        </tfoot>
      </table>
      {actual.notas && <p>Notas: {actual.notas}</p>}
    </section>
  );
}
