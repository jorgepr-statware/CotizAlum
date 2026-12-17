import { useState } from 'react';
import { LARGOS_COMUNES, type ConfigCortes, type PlanCortes, type Sobrante } from '../pricing/cortes';
import type { LineaTotal } from '../pricing/obra';
import { formatoMedida, nuevoId } from '../state/useCotizacion';

interface Props {
  config: ConfigCortes;
  lineas: LineaTotal[];
  plan: PlanCortes | null;
  onCambiar: (c: ConfigCortes) => void;
}

/** Número que se guarda al escribir, pero permite borrar el campo mientras se edita. */
function CampoNumero({ etiqueta, valor, max, onCambiar }: { etiqueta: string; valor: number; max: number; onCambiar: (n: number) => void }) {
  const [texto, setTexto] = useState(String(valor));
  return (
    <label>
      {etiqueta}
      <input
        type="number"
        inputMode="decimal"
        min={0}
        max={max}
        step="any"
        value={texto}
        onChange={(e) => {
          setTexto(e.target.value);
          const n = parseFloat(e.target.value);
          if (n >= 0 && n <= max) onCambiar(n);
        }}
        onBlur={() => setTexto(String(valor))}
      />
    </label>
  );
}

const claveDe = (x: { perfil: string; color: string }) => `${x.perfil}|${x.color}`;

export function ConfigurarCortes({ config, lineas, plan, onCambiar }: Props) {
  const [otroLargo, setOtroLargo] = useState('');
  const perfiles = lineas.filter((l) => l.tipo === 'perfil').map((l) => ({ perfil: l.concepto, color: l.color ?? '' }));
  const [elegido, setElegido] = useState('');
  const [largo, setLargo] = useState('');
  const [cantidad, setCantidad] = useState('1');

  const largos = [...new Set([...LARGOS_COMUNES, ...config.largos])].sort((a, b) => b - a);
  const cambiar = (c: Partial<ConfigCortes>) => onCambiar({ ...config, ...c });
  const alternarLargo = (l: number) => cambiar({ largos: config.largos.includes(l) ? config.largos.filter((x) => x !== l) : [...config.largos, l] });

  const nOtro = parseFloat(otroLargo);
  const otroValido = nOtro >= 50 && nOtro <= 2000;
  const agregarLargo = () => {
    if (!otroValido) return;
    if (!config.largos.includes(nOtro)) cambiar({ largos: [...config.largos, nOtro] });
    setOtroLargo('');
  };

  const perfil = perfiles.find((p) => claveDe(p) === elegido) ?? perfiles[0];
  const nLargo = parseFloat(largo);
  const nCant = parseInt(cantidad, 10);
  const sobranteValido = !!perfil && nLargo > 0 && nLargo <= 2000 && nCant >= 1 && nCant <= 999;
  const agregarSobrante = () => {
    if (!sobranteValido) return;
    cambiar({ sobrantes: [...config.sobrantes, { id: nuevoId(), ...perfil, largo: nLargo, cantidad: nCant }] });
    setLargo('');
    setCantidad('1');
  };

  const usados = (s: Sobrante) => {
    const g = plan?.grupos.find((x) => claveDe(x) === claveDe(s));
    return g ? g.tiras.filter((t) => t.sobrante && t.largo === s.largo).reduce((n, t) => n + t.repetir, 0) : 0;
  };

  return (
    <div className="config-cortes">
      <fieldset>
        <legend>Tiras que puedes comprar</legend>
        <div className="largos">
          {largos.map((l) => (
            <label key={l} className="label-check">
              <input type="checkbox" checked={config.largos.includes(l)} onChange={() => alternarLargo(l)} />
              {formatoMedida(l)}
            </label>
          ))}
        </div>
        <form
          className="fila-agregar"
          onSubmit={(e) => {
            e.preventDefault();
            agregarLargo();
          }}
        >
          <label>
            Otro largo (cm)
            <input type="number" inputMode="decimal" step="any" value={otroLargo} onChange={(e) => setOtroLargo(e.target.value)} placeholder="ej. 600" />
          </label>
          <button className="btn" disabled={!otroValido}>
            Agregar
          </button>
        </form>
        {config.largos.length === 0 && <p className="aviso">Sin ningún largo marcado solo se usan los sobrantes.</p>}
      </fieldset>

      <fieldset>
        <legend>Pérdidas</legend>
        <div className="fila-3">
          <CampoNumero etiqueta="Disco (mm)" valor={config.disco} max={20} onCambiar={(disco) => cambiar({ disco })} />
          <CampoNumero etiqueta="Despunte por tira (cm)" valor={config.despunte} max={50} onCambiar={(despunte) => cambiar({ despunte })} />
          <CampoNumero etiqueta="Retazo útil desde (cm)" valor={config.retazoMin} max={600} onCambiar={(retazoMin) => cambiar({ retazoMin })} />
        </div>
      </fieldset>

      <fieldset className="config-ancho">
        <legend>Sobrantes que ya tienes (opcional)</legend>
        {config.sobrantes.length > 0 && (
          <ul className="lista-sobrantes">
            {config.sobrantes.map((s) => (
              <li key={s.id}>
                <span>
                  <strong>
                    {s.cantidad} × {s.largo} cm
                  </strong>{' '}
                  {s.perfil}, {s.color}
                </span>
                {plan && <span className="muted small">{usados(s) > 0 ? 'se usa' : 'no se usa en este plan'}</span>}
                <button className="link link-rojo" onClick={() => cambiar({ sobrantes: config.sobrantes.filter((x) => x.id !== s.id) })}>
                  Quitar
                </button>
              </li>
            ))}
          </ul>
        )}
        <form
          className="fila-agregar"
          onSubmit={(e) => {
            e.preventDefault();
            agregarSobrante();
          }}
        >
          <label className="campo-perfil">
            Perfil y color
            <select value={perfil ? claveDe(perfil) : ''} onChange={(e) => setElegido(e.target.value)}>
              {perfiles.map((p) => (
                <option key={claveDe(p)} value={claveDe(p)}>
                  {p.perfil}, {p.color}
                </option>
              ))}
            </select>
          </label>
          <label>
            Largo (cm)
            <input type="number" inputMode="decimal" step="any" value={largo} onChange={(e) => setLargo(e.target.value)} placeholder="ej. 240" />
          </label>
          <label>
            Cantidad
            <input type="number" inputMode="numeric" min={1} max={999} value={cantidad} onChange={(e) => setCantidad(e.target.value)} />
          </label>
          <button className="btn" disabled={!sobranteValido}>
            Agregar
          </button>
        </form>
      </fieldset>
    </div>
  );
}
