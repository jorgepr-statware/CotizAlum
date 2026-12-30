import { useMemo, useState } from 'react';
import { calcularPrecio, getSerie, getTipo, resolverOpciones, valoresIniciales } from '../pricing/catalog';
import { lateralDe } from '../pricing/bandera';
import { altosModulos, modulosDe } from '../pricing/compuesta';
import { TABLEROS_ESPECIAL, type Tablero } from '../pricing/formulas';
import type { InputField, Lateral, Modulo, TipoProducto } from '../pricing/types';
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

/** Aplica un cambio y limpia las listas que dependen de otros campos (grosor, orden de hojas) si su valor ya no existe. */
const aplicarCambio = (inputs: InputField[], prev: Record<string, unknown>, input: InputField, v: unknown) => {
  const next = { ...prev, [input.id]: v };
  for (const otro of inputs) {
    if (otro === input || otro.type !== 'select' || typeof otro.options !== 'function' || next[otro.id] === undefined) continue;
    const ops = resolverOpciones(otro, next);
    if (!ops.some((o) => o.value === next[otro.id])) next[otro.id] = !otro.primeraPorDefecto && ops.length === 1 ? ops[0].value : undefined;
  }
  return next;
};

/** Un campo de opciones: select, stepper o casilla. */
function Campo({ input, valores, onCambiar }: { input: InputField; valores: Record<string, unknown>; onCambiar: (v: unknown) => void }) {
  const v = valores[input.id];
  if (input.visible && !input.visible(valores)) return null;
  if (input.type === 'modulos' || input.type === 'lateral') return null;
  if (input.type === 'tableros') return <EditorTableros input={input} tableros={Array.isArray(v) ? (v as Tablero[]) : []} onCambiar={onCambiar} />;
  if (input.type === 'select') {
    const ops = resolverOpciones(input, valores);
    return (
      <label>
        {input.label}
        <select value={v === undefined ? (input.primeraPorDefecto ? (ops[0]?.value ?? '') : '') : String(v)} onChange={(e) => onCambiar(e.target.value || undefined)}>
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
      <label className="label-inline">
        {input.label}
        <Stepper value={Number(v ?? input.defaultValue ?? 0)} min={input.min} max={input.max} onChange={(n) => onCambiar(n)} label={input.label} />
      </label>
    );
  }
  return (
    <label className="label-check">
      <input type="checkbox" checked={v === true} onChange={(e) => onCambiar(e.target.checked)} />
      {input.label}
    </label>
  );
}

/** Tableros de una puerta especial, de abajo hacia arriba. El de arriba toma lo que sobra. */
function EditorTableros({ input, tableros, onCambiar }: { input: InputField; tableros: Tablero[]; onCambiar: (t: Tablero[]) => void }) {
  const lista: Tablero[] = tableros.length ? tableros : TABLEROS_ESPECIAL;
  const cambiar = (i: number, t: Tablero) => onCambiar(lista.map((x, j) => (j === i ? t : x)));
  return (
    <div className="tableros">
      <span className="tableros-titulo">{input.label}</span>
      {lista.map((t, i) => (
        <div key={i} className="tablero">
          <strong>{i + 1}</strong>
          <select aria-label={`Tablero ${i + 1}`} value={t.tipo} onChange={(e) => cambiar(i, { ...t, tipo: e.target.value as Tablero['tipo'] })}>
            <option value="vidrio">Vidrio</option>
            <option value="duela">Duela</option>
          </select>
          {i < lista.length - 1 ? (
            <label className="label-inline">
              Alto (cm)
              <input type="number" inputMode="decimal" min={1} value={t.alto || ''} onChange={(e) => cambiar(i, { ...t, alto: parseFloat(e.target.value) || 0 })} />
            </label>
          ) : (
            <span className="muted">el alto restante</span>
          )}
          <button type="button" className="btn btn-chico" onClick={() => onCambiar(lista.filter((_, j) => j !== i))} disabled={lista.length <= 1} aria-label={`Quitar tablero ${i + 1}`}>
            ✕
          </button>
        </div>
      ))}
      <button type="button" className="btn btn-chico" onClick={() => onCambiar([...lista.slice(0, -1), { ...lista[lista.length - 1], alto: lista[lista.length - 1].alto || 50 }, { tipo: 'vidrio', alto: 0 }])}>
        + Agregar tablero arriba
      </button>
    </div>
  );
}

/** Fijo o ventana al lado de una puerta bandera. */
function EditorLateral({ input, lateral, recordados, onCambiar }: { input: InputField; lateral?: Lateral; recordados: Record<string, unknown>; onCambiar: (l: Lateral) => void }) {
  const tipos: TipoProducto[] = input.tiposModulo?.() ?? [];
  const t = tipos.find((x) => x.id === lateral?.tipoId);
  const elegir = (tipoId: string) => {
    const nuevo = tipos.find((x) => x.id === tipoId)!;
    const datos = valoresIniciales(nuevo, { ...recordados, ...(lateral ? { vidrio: lateral.datos.vidrio, grosor: lateral.datos.grosor } : {}) });
    delete datos.color;
    onCambiar({ tipoId, ancho: lateral?.ancho ?? 60, datos });
  };
  return (
    <fieldset className="modulos">
      <legend>{input.label}</legend>
      <div className="modulo">
        <label>
          Tipo
          <select value={lateral?.tipoId ?? ''} onChange={(e) => elegir(e.target.value)}>
            {!lateral && <option value="">Selecciona…</option>}
            {tipos.map((x) => (
              <option key={x.id} value={x.id}>
                {x.nombre} · {getSerie(x.serieId)?.nombre}
              </option>
            ))}
          </select>
        </label>
        {lateral && (
          <>
            <label>
              Ancho (cm); la puerta toma el resto
              <input type="number" inputMode="decimal" min={1} value={lateral.ancho || ''} onChange={(e) => onCambiar({ ...lateral, ancho: parseFloat(e.target.value) || 0 })} />
            </label>
            {t?.inputs
              .filter((x) => x.id !== 'color')
              .map((x) => (
                <Campo key={x.id} input={x} valores={lateral.datos} onCambiar={(v) => onCambiar({ ...lateral, datos: aplicarCambio(t.inputs, lateral.datos, x, v) })} />
              ))}
          </>
        )}
      </div>
    </fieldset>
  );
}

/** Módulos de una ventana compuesta, de abajo hacia arriba. */
function EditorModulos({ input, modulos, alto, recordados, onCambiar }: { input: InputField; modulos: Modulo[]; alto: number; recordados: Record<string, unknown>; onCambiar: (m: Modulo[]) => void }) {
  const tipos: TipoProducto[] = input.tiposModulo?.() ?? [];
  const altos = altosModulos({ width: 0, height: alto, modulos });
  const cambiar = (i: number, m: Modulo) => onCambiar(modulos.map((x, j) => (j === i ? m : x)));
  const nuevoModulo = (tipoId: string, previo?: Modulo): Modulo => {
    const t = tipos.find((x) => x.id === tipoId)!;
    // El vidrio del módulo anterior se conserva como punto de partida
    const datos = valoresIniciales(t, { ...recordados, ...(previo ? { vidrio: previo.datos.vidrio, grosor: previo.datos.grosor } : {}) });
    delete datos.color;
    return { tipoId, alto: previo?.alto ?? 100, ...(previo?.restante ? { restante: true } : {}), datos };
  };
  const mover = (i: number, d: number) => {
    const m = [...modulos];
    [m[i], m[i + d]] = [m[i + d], m[i]];
    onCambiar(m);
  };
  return (
    <fieldset className="modulos">
      <legend>{input.label}</legend>
      {modulos.map((m, i) => {
        const t = tipos.find((x) => x.id === m.tipoId);
        const lugar = i === 0 ? 'abajo' : i === modulos.length - 1 ? 'arriba' : 'en medio';
        return (
          <div key={i} className="modulo">
            <div className="modulo-cabeza">
              <strong>
                Módulo {i + 1} <span className="muted">({lugar})</span>
              </strong>
              <span className="espacio" />
              <button type="button" className="btn btn-chico" onClick={() => mover(i, 1)} disabled={i === modulos.length - 1} aria-label={`Subir módulo ${i + 1}`}>
                ↑
              </button>
              <button type="button" className="btn btn-chico" onClick={() => mover(i, -1)} disabled={i === 0} aria-label={`Bajar módulo ${i + 1}`}>
                ↓
              </button>
              <button type="button" className="btn btn-chico" onClick={() => onCambiar(modulos.filter((_, j) => j !== i))} disabled={modulos.length <= 2} aria-label={`Quitar módulo ${i + 1}`}>
                ✕
              </button>
            </div>
            <label>
              Tipo
              <select value={m.tipoId} onChange={(e) => cambiar(i, nuevoModulo(e.target.value, m))}>
                {tipos.map((x) => (
                  <option key={x.id} value={x.id}>
                    {x.nombre}
                  </option>
                ))}
              </select>
            </label>
            <div className="modulo-alto">
              <label>
                Alto (cm)
                <input
                  type="number"
                  inputMode="decimal"
                  min={1}
                  value={m.restante ? (Number.isFinite(altos[i]) ? Math.round(altos[i] * 10) / 10 : '') : m.alto || ''}
                  disabled={m.restante}
                  onChange={(e) => cambiar(i, { ...m, alto: parseFloat(e.target.value) || 0 })}
                />
              </label>
              <label className="label-check">
                <input type="radio" name="modulo-restante" checked={m.restante === true} onChange={() => onCambiar(modulos.map((x, j) => ({ ...x, restante: j === i, alto: j === i ? x.alto : x.alto || Math.round(altos[j]) })))} />
                Toma el alto restante
              </label>
            </div>
            {t?.inputs
              .filter((x) => x.id !== 'color')
              .map((x) => (
                <Campo key={x.id} input={x} valores={m.datos} onCambiar={(v) => cambiar(i, { ...m, datos: aplicarCambio(t.inputs, m.datos, x, v) })} />
              ))}
          </div>
        );
      })}
      <button type="button" className="btn" onClick={() => onCambiar([...modulos, { ...nuevoModulo(tipos.find((x) => x.icono === 'fijo')?.id ?? tipos[0].id, modulos[modulos.length - 1]), restante: false, alto: 100 }])}>
        + Agregar módulo arriba
      </button>
    </fieldset>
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

  const cambiar = (input: InputField, v: unknown) => setValores((prev) => aplicarCambio(tipo.inputs, prev, input, v));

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
            {tipo.inputs.map((input) => (
              <Campo key={input.id} input={input} valores={valores} onCambiar={(v) => cambiar(input, v)} />
            ))}
          </fieldset>
          {tipo.inputs
            .filter((input) => input.type === 'modulos')
            .map((input) => (
              <EditorModulos key={input.id} input={input} modulos={modulosDe(valores)} alto={h} recordados={recordados} onCambiar={(m) => cambiar(input, m)} />
            ))}
          {tipo.inputs
            .filter((input) => input.type === 'lateral')
            .map((input) => (
              <EditorLateral key={input.id} input={input} lateral={lateralDe(valores)} recordados={recordados} onCambiar={(l) => cambiar(input, l)} />
            ))}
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
              {resultado.avisos?.map((a) => (
                <p key={a} className="aviso">
                  {a}
                </p>
              ))}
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
