import { useEffect, useState } from 'react';
import { FormularioProducto } from './components/FormularioProducto';
import { SeleccionSerie, SeleccionTipo } from './components/Seleccion';
import { VistaCotizacion } from './components/VistaCotizacion';
import { VistaDespiece } from './components/VistaDespiece';
import { VistaVenta } from './components/VistaVenta';
import { getSerie, getTipo } from './pricing/catalog';
import { useCotizacion } from './state/useCotizacion';

/**
 * Flujo: Cotización → (1) Serie → (2) Tipo → (3) Medidas y opciones.
 * La navegación es por estado (sin router), así funciona igual en GitHub Pages y Vercel.
 */
type Vista =
  | { v: 'cotizacion' }
  | { v: 'serie' }
  | { v: 'tipo'; serieId: string }
  | { v: 'form'; tipoId: string; itemId?: string }
  /** Desglose y cortes de la obra abierta, o de una guardada sin abrirla. */
  | { v: 'despiece'; obra: 'actual' | string }
  /** Precios de venta e impresión de la cotización actual. */
  | { v: 'venta' };

export default function App() {
  const api = useCotizacion();
  const [vista, setVista] = useState<Vista>({ v: 'cotizacion' });

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [vista]);

  const irA = (v: Vista) => setVista(v);
  const obra = vista.v !== 'despiece' ? undefined : vista.obra === 'actual' ? api.actual : api.guardadas.find((g) => g.id === vista.obra);
  const tipoActual = vista.v === 'form' ? getTipo(vista.tipoId) : undefined;
  const serieActual = vista.v === 'tipo' ? getSerie(vista.serieId) : tipoActual ? getSerie(tipoActual.serieId) : undefined;
  const itemEditando = vista.v === 'form' && vista.itemId ? api.actual.items.find((i) => i.id === vista.itemId) : undefined;

  return (
    <div className="app">
      <header className="topbar no-print">
        <button className="marca" onClick={() => irA({ v: 'cotizacion' })}>
          Cotiz<span>Alum</span>
        </button>
        {vista.v !== 'cotizacion' && (
          <nav className="migas" aria-label="Pasos">
            <button onClick={() => irA({ v: 'cotizacion' })}>Cotización</button>
            {(vista.v === 'despiece' || vista.v === 'venta') && (
              <>
                <span>›</span>
                <button disabled>{vista.v === 'venta' ? 'Precios e impresión' : 'Desglose y cortes'}</button>
              </>
            )}
            {!itemEditando && vista.v !== 'despiece' && vista.v !== 'venta' && (
              <>
                <span>›</span>
                <button onClick={() => irA({ v: 'serie' })} disabled={vista.v === 'serie'}>
                  {serieActual ? serieActual.nombre : 'Serie'}
                </button>
              </>
            )}
            {serieActual && !itemEditando && (
              <>
                <span>›</span>
                <button onClick={() => irA({ v: 'tipo', serieId: serieActual.id })} disabled={vista.v === 'tipo'}>
                  {tipoActual ? tipoActual.nombre : 'Tipo'}
                </button>
              </>
            )}
          </nav>
        )}
        {api.actual.nombre && vista.v === 'cotizacion' && <span className="cot-nombre">{api.actual.nombre}</span>}
      </header>

      <main>
        {vista.v === 'cotizacion' && (
          <VistaCotizacion
            api={api}
            onAgregar={() => irA({ v: 'serie' })}
            onDespiece={(id) => irA({ v: 'despiece', obra: id })}
            onVenta={() => irA({ v: 'venta' })}
            onEditar={(itemId) => {
              const item = api.actual.items.find((i) => i.id === itemId);
              if (item) irA({ v: 'form', tipoId: item.tipoId, itemId });
            }}
          />
        )}
        {obra && <VistaDespiece obra={obra} onConfig={(c) => api.guardarCortes(obra.id, c)} onVolver={() => irA({ v: 'cotizacion' })} />}
        {vista.v === 'venta' && <VistaVenta api={api} onVolver={() => irA({ v: 'cotizacion' })} />}
        {vista.v === 'serie' && <SeleccionSerie onElegir={(serieId) => irA({ v: 'tipo', serieId })} />}
        {vista.v === 'tipo' && <SeleccionTipo serieId={vista.serieId} onElegir={(tipoId) => irA({ v: 'form', tipoId })} />}
        {vista.v === 'form' && (
          <FormularioProducto
            key={vista.tipoId + (vista.itemId ?? '')}
            tipoId={vista.tipoId}
            item={itemEditando}
            recordados={api.recordados}
            onCancelar={() => irA(itemEditando ? { v: 'cotizacion' } : { v: 'tipo', serieId: tipoActual!.serieId })}
            onGuardar={(item, recordar) => {
              api.guardarItem(item);
              api.recordar(recordar);
              irA({ v: 'cotizacion' });
            }}
          />
        )}
      </main>
    </div>
  );
}
