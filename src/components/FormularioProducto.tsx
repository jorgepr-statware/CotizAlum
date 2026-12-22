import { useMemo, useState } from 'react';
import { calcularPrecio, getSerie, getTipo, resolverOpciones, valoresIniciales } from '../pricing/catalog';
import type { InputField } from '../pricing/types';
import { construirItem, formatoMoneda, type ItemCotizacion } from '../state/useCotizacion';
import { IconoProducto } from './IconoProducto';

interface Props {
  tipoId: string;
  item?: ItemCotizacion;
  recordados: Record<string, unknown>;
  onGuardar: (item: ItemCotizacion, valoresARecordar: Record<string, unknown>) => void;
  onCancelar: () => void;
}

function Stepper({ value, min = 0, max = 99, onChange, label }: { value: number; min?: number; max?: number; onChange: (v: number) => void; label: string }) {
  return (
    <div className="stepper" role="group" aria-label={label}>
      <button type="button" onClick={() => onChange(value - 1)} disabled={value <= min} aria-label={`Menos ${label}`}>
        −
      </button>
      <span>{value}</span>
      <button type="button" onClick={() => onChange(value + 1)} disabled={value >= max} aria-label={`Más ${label}`}>
        +
      </button>
    </div>
  );
}

export function FormularioProducto({ tipoId, item, recordados, onGuardar, onCancelar }: Props) {
  const tipo = getTipo(tipoId);
  const [width, setWidth] = useState(item ? String(item.width) : '');
  const [height, setHeight] = useState(item ? String(item.height) : '');
  const [cantidad, setCantidad] = useState(item?.cantidad ?? 1);
  const [valores, setValores] = useState<Record<string, unknown>>(() =>
    item
      ? // Cotizaciones anteriores guardaban el mosquitero como sí/no
        { ...item.datos, ...(item.datos.mosquiteros === undefined && item.datos.mosquitero === true ? { mosquiteros: 1 } : {}) }
      : tipo
        ? valoresIniciales(tipo, recordados)
        : {},
  );
  const [ubicacion, setUbicacion] = useState(item?.ubicacion ?? '');
  const [intentado, setIntentado] = useState(false);

  const w = parseFloat(width);
  const h = parseFloat(height);

  const resultado = useMemo(
    () => (tipo ? calcularPrecio(tipo, { ...valores, width: w, height: h }) : null),
    [tipo, valores, w, h],
  );

  if (!tipo || !resultado) return <p>Tipo de producto no encontrado.</p>;
  const serie = getSerie(tipo.serieId);

  const cambiar = (input: InputField, v: unknown) => {
    setValores((prev) => {
      const next = { ...prev, [input.id]: v };
      // Las listas que dependen de otros campos (grosor, orden de hojas) se limpian si su valor ya no existe
      for (const otro of tipo.inputs) {
        if (otro === input || otro.type !== 'select' || typeof otro.options !== 'function' || next[otro.id] === undefined) continue;
        const ops = resolverOpciones(otro, next);
        if (!ops.some((o) => o.value === next[otro.id])) next[otro.id] = !otro.primeraPorDefecto && ops.length === 1 ? ops[0].value : undefined;
      }
      return next;
    });
  };

  const guardar = () => {
    setIntentado(true);
    const { item: nuevo } = construirItem(tipo.id, w, h, cantidad, valores, item?.id, ubicacion.trim());
    if (!nuevo) return;
    const aRecordar: Record<string, unknown> = {};
    tipo.inputs.filter((i) => i.recordar).forEach((i) => (aRecordar[i.id] = valores[i.id]));
    onGuardar(nuevo, aRecordar);
  };

  const pendientes = resultado.lineas.filter((l) => l.estado === 'pendiente');
  const faltantes = resultado.lineas.filter((l) => l.estado === 'no-encontrado');
  const mostrarErrores = intentado || (width !== '' && height !== '');

  return (
    <section className="formulario">
      <h2 className="paso-titulo">
        <span className="paso-num">3</span> {item ? 'Editar' : 'Configura'}: {tipo.nombre} · {serie?.nombre}
      </h2>

      <div className="form-layout">
        <div className="form-campos">
          {tipo.aviso && <p className="aviso">{tipo.aviso}</p>}

          <fieldset>
            <legend>Medidas (cm)</legend>
            <div className="fila-2">
              <label>
                Ancho
                <input type="number" inputMode="decimal" min={1} value={width} onChange={(e) => setWidth(e.target.value)} placeholder="ej. 120" autoFocus />
              </label>
              <label>
                Alto
                <input type="number" inputMode="decimal" min={1} value={height} onChange={(e) => setHeight(e.target.value)} placeholder="ej. 100" />
              </label>
            </div>
            <label>
              Ubicación
              <input value={ubicacion} onChange={(e) => setUbicacion(e.target.value)} placeholder="ej. Cocina, Sala 3, Cuarto principal del 4to piso" maxLength={80} />
            </label>
            <label className="label-inline">
              Cantidad
              <Stepper value={cantidad} min={1} max={999} onChange={setCantidad} label="cantidad" />
            </label>
          </fieldset>

          <fieldset>
            <legend>Opciones</legend>
            {tipo.inputs.map((input) => {
              const v = valores[input.id];
              if (input.type === 'select') {
                const ops = resolverOpciones(input, valores);
                return (
                  <label key={input.id}>
                    {input.label}
                    <select
                      value={v === undefined ? (input.primeraPorDefecto ? (ops[0]?.value ?? '') : '') : String(v)}
                      onChange={(e) => cambiar(input, e.target.value || undefined)}
                    >
                      {!input.primeraPorDefecto && <option value="">Selecciona…</option>}
                      {ops.map((o) => (
                        <option key={o.value} value={o.value}>
                          {o.label}
                        </option>
                      ))}
                    </select>
                  </label>
                );
              }
              if (input.type === 'stepper') {
                return (
                  <label key={input.id} className="label-inline">
                    {input.label}
                    <Stepper value={Number(v ?? input.defaultValue ?? 0)} min={input.min} max={input.max} onChange={(n) => cambiar(input, n)} label={input.label} />
                  </label>
                );
              }
              return (
                <label key={input.id} className="label-check">
                  <input type="checkbox" checked={v === true} onChange={(e) => cambiar(input, e.target.checked)} />
                  {input.label}
                </label>
              );
            })}
          </fieldset>
        </div>

        <aside className="form-resumen">
          <div className="resumen-icono">
            <IconoProducto icono={tipo.icono} size={96} />
            {tipo.describir && <span className="config-code">{tipo.describir({ ...valores, width: w, height: h })}</span>}
          </div>
          {mostrarErrores && resultado.errores.length > 0 ? (
            <ul className="errores">
              {resultado.errores.map((e) => (
                <li key={e}>{e}</li>
              ))}
            </ul>
          ) : resultado.errores.length === 0 ? (
            <>
              <div className="precio-preview">
                <span>Precio unitario</span>
                <strong>{formatoMoneda(resultado.total)}</strong>
                {cantidad > 1 && <small>× {cantidad} = {formatoMoneda(resultado.total * cantidad)}</small>}
              </div>
              {(pendientes.length > 0 || faltantes.length > 0) && (
                <p className="aviso">
                  {pendientes.length > 0 && `${pendientes.length} pieza(s) con precio pendiente (=1). `}
                  {faltantes.length > 0 && `${faltantes.length} pieza(s) sin precio en las listas.`}
                </p>
              )}
              <details className="desglose">
                <summary>Ver desglose</summary>
                <table>
                  <thead>
                    <tr>
                      <th>Concepto</th>
                      <th className="num">Cant.</th>
                      <th className="num">Importe</th>
                    </tr>
                  </thead>
                  <tbody>
                    {resultado.lineas.map((l, i) => (
                      <tr key={i} className={`estado-${l.estado}`} title={l.nota}>
                        <td>
                          {l.concepto}
                          {l.estado === 'pendiente' && <span className="badge">precio 1</span>}
                          {l.estado === 'no-encontrado' && <span className="badge badge-rojo">falta</span>}
                          {l.nota && <small className="nota">{l.nota}</small>}
                        </td>
                        <td className="num">
                          {l.cantidad} {l.unidad}
                        </td>
                        <td className="num">{formatoMoneda(l.importe)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </details>
            </>
          ) : (
            <p className="muted">Captura las medidas y opciones para ver el precio.</p>
          )}
        </aside>
      </div>

      <div className="acciones">
        <button className="btn" onClick={onCancelar}>
          Cancelar
        </button>
        <button className="btn btn-primario" onClick={guardar} disabled={intentado && resultado.errores.length > 0}>
          {item ? 'Guardar cambios' : 'Agregar a la cotización'}
        </button>
      </div>
    </section>
  );
}
