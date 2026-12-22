import { useEffect, useMemo, useState } from 'react';
import { CONFIG_CORTES, planearCortes, type ConfigCortes, type PlanCortes } from '../pricing/cortes';
import { clavesVentana, desglosarObra, type DesgloseObra, type LineaTotal } from '../pricing/obra';
import { formatoMedida, formatoMoneda, type Cotizacion } from '../state/useCotizacion';
import { ConfigurarCortes } from './ConfigurarCortes';
import { PlanDeCortes } from './PlanDeCortes';

interface Props {
  obra: Cotizacion;
  onConfig: (cortes: ConfigCortes) => void;
  onVolver: () => void;
}

type Pestana = 'desglose' | 'cortes';

/** El navegador usa el título de la página como nombre del PDF. */
const imprimir = (titulo: string) => {
  const previo = document.title;
  document.title = titulo;
  window.addEventListener('afterprint', () => (document.title = previo), { once: true });
  window.print();
};

/** Calcula el plan fuera del render: en obras grandes puede tardar un par de segundos. */
function usePlan(piezas: DesgloseObra['piezas'], config: ConfigCortes, activo: boolean) {
  const [plan, setPlan] = useState<PlanCortes | null>(null);
  useEffect(() => {
    setPlan(null);
    if (!activo) return;
    const t = setTimeout(() => setPlan(planearCortes(piezas, config)), 200);
    return () => clearTimeout(t);
  }, [piezas, config, activo]);
  return plan;
}

export function VistaDespiece({ obra, onConfig, onVolver }: Props) {
  const [pestana, setPestana] = useState<Pestana>('desglose');
  const [seleccion, setSeleccion] = useState<ReadonlySet<string>>(() => new Set(obra.items.map((i) => i.id)));
  const config = obra.cortes ?? CONFIG_CORTES;

  const claves = useMemo(() => clavesVentana(obra.items), [obra.items]);
  const desglose = useMemo(() => desglosarObra(obra.items, seleccion), [obra.items, seleccion]);
  const plan = usePlan(desglose.piezas, config, pestana === 'cortes');

  const elegidas = obra.items.filter((i) => seleccion.has(i.id));
  const cotizado = elegidas.reduce((s, i) => s + i.precioUnitario * i.cantidad, 0);
  const todas = elegidas.length === obra.items.length;
  const nombre = obra.nombre || obra.cliente || 'Obra sin nombre';
  const titulo = pestana === 'desglose' ? 'Desglose de materiales' : 'Plan de cortes';

  const alternar = (id: string) =>
    setSeleccion((s) => {
      const n = new Set(s);
      if (!n.delete(id)) n.add(id);
      return n;
    });

  return (
    <section>
      <div className="no-print">
        <div className="barra">
          <h2 className="titulo-obra">{nombre}</h2>
          <span className="espacio" />
          <button className="btn" onClick={onVolver}>
            Volver
          </button>
          <button
            className="btn btn-primario"
            onClick={() => imprimir(`${titulo} - ${nombre}`)}
            disabled={elegidas.length === 0 || (pestana === 'cortes' && !plan)}
          >
            Imprimir / PDF
          </button>
        </div>

        <fieldset className="selector">
          <legend>Ventanas incluidas</legend>
          <div className="selector-barra">
            <span className="muted">
              {elegidas.length} de {obra.items.length}
            </span>
            <button className="link" onClick={() => setSeleccion(new Set(obra.items.map((i) => i.id)))} disabled={todas}>
              Todas
            </button>
            <button className="link" onClick={() => setSeleccion(new Set())} disabled={elegidas.length === 0}>
              Ninguna
            </button>
          </div>
          <div className="selector-lista">
            {obra.items.map((i) => (
              <label key={i.id} className="label-check">
                <input type="checkbox" checked={seleccion.has(i.id)} onChange={() => alternar(i.id)} />
                <strong>{claves.get(i.id)}</strong>
                <span>
                  {i.nombre}
                  <small className="muted">
                    {i.ubicacion && ` ${i.ubicacion} ·`}
                    {' '}
                    {formatoMedida(i.width)} × {formatoMedida(i.height)} · {i.cantidad} pza
                  </small>
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        <div className="pestanas" role="tablist">
          <button role="tab" aria-selected={pestana === 'desglose'} onClick={() => setPestana('desglose')}>
            Desglose
          </button>
          <button role="tab" aria-selected={pestana === 'cortes'} onClick={() => setPestana('cortes')}>
            Cortes de perfiles
          </button>
        </div>

        {pestana === 'cortes' && <ConfigurarCortes config={config} lineas={desglose.lineas} plan={plan} onCambiar={onConfig} />}
      </div>

      <div className="hoja">
        <header className="print-only">
          <h1>{titulo}</h1>
          <div>
            <div>Obra: {nombre}</div>
            {obra.cliente && obra.cliente !== nombre && <div>Cliente: {obra.cliente}</div>}
            <div>Fecha: {new Date().toLocaleDateString('es-MX', { dateStyle: 'long' })}</div>
          </div>
        </header>

        {elegidas.length > 0 && (
          <table className="print-only tabla">
            <thead>
              <tr>
                <th>Clave</th>
                <th>Ventana</th>
                <th>Medidas</th>
                <th className="num">Cant.</th>
              </tr>
            </thead>
            <tbody>
              {elegidas.map((i) => (
                <tr key={i.id}>
                  <td>{claves.get(i.id)}</td>
                  <td>{i.nombre}</td>
                  <td className="sin-salto">
                    {formatoMedida(i.width)} × {formatoMedida(i.height)}
                  </td>
                  <td className="num">{i.cantidad}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {desglose.conError.length > 0 && <p className="aviso">No se pudieron calcular: {desglose.conError.join(', ')}. Ábrelas con Editar para corregirlas.</p>}

        {elegidas.length === 0 ? (
          <p className="vacio">Elige al menos una ventana.</p>
        ) : pestana === 'desglose' ? (
          <TablaDesglose desglose={desglose} cotizado={cotizado} />
        ) : plan ? (
          <PlanDeCortes plan={plan} config={config} />
        ) : (
          <p className="vacio" role="status">
            Calculando cortes…
          </p>
        )}
      </div>
    </section>
  );
}

const SECCIONES: { tipo: LineaTotal['tipo']; titulo: string }[] = [
  { tipo: 'perfil', titulo: 'Perfiles de aluminio' },
  { tipo: 'vidrio', titulo: 'Vidrio' },
  { tipo: 'aditamento', titulo: 'Aditamentos' },
];

function TablaDesglose({ desglose, cotizado }: { desglose: DesgloseObra; cotizado: number }) {
  const pendientes = desglose.lineas.filter((l) => l.estado !== 'ok').length;
  return (
    <>
      {pendientes > 0 && <p className="aviso">{pendientes} concepto(s) sin precio real todavía: el total está incompleto.</p>}
      {Math.abs(cotizado - desglose.total) >= 0.01 && (
        <p className="aviso no-print">
          La cotización dice {formatoMoneda(cotizado)} porque se calculó con otros precios. Este desglose usa los actuales; usa «Recalcular precios» en la cotización para
          igualarlos.
        </p>
      )}
      <table className="tabla">
        {SECCIONES.map(({ tipo, titulo }) => {
          const lineas = desglose.lineas.filter((l) => l.tipo === tipo);
          if (!lineas.length) return null;
          return (
            <tbody key={tipo}>
              <tr className="tabla-seccion">
                <th>{titulo}</th>
                <th>{tipo === 'perfil' ? 'Color' : ''}</th>
                <th className="num">Cantidad</th>
                <th className="num">Importe</th>
              </tr>
              {lineas.map((l) => (
                <tr key={`${l.concepto}|${l.color}|${l.unidad}`}>
                  <td>
                    {l.concepto}
                    {l.estado === 'pendiente' && <span className="badge">precio pendiente</span>}
                    {l.estado === 'no-encontrado' && <span className="badge badge-rojo">sin precio</span>}
                  </td>
                  <td>{l.color}</td>
                  <td className="num">
                    {tipo === 'perfil' ? `${(l.cantidad / 100).toFixed(2)} m` : `${l.cantidad} ${l.unidad}`}
                    {l.tiras !== undefined && <small className="nota">{l.tiras.toFixed(2)} tiras</small>}
                  </td>
                  <td className="num">{formatoMoneda(l.importe)}</td>
                </tr>
              ))}
              <tr className="tabla-subtotal">
                <td colSpan={3} className="num">
                  Subtotal
                </td>
                <td className="num">{formatoMoneda(lineas.reduce((s, l) => s + l.importe, 0))}</td>
              </tr>
            </tbody>
          );
        })}
        <tfoot>
          <tr>
            <td colSpan={3} className="num">
              Total
            </td>
            <td className="num">
              <strong>{formatoMoneda(desglose.total)}</strong>
            </td>
          </tr>
        </tfoot>
      </table>
      <p className="muted small">Las tiras son el equivalente exacto, sin merma. Para saber cuántas comprar, usa «Cortes de perfiles».</p>
    </>
  );
}
