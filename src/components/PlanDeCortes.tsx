import type { CostoCompra } from '../pricing/compra';
import { perdidaPorCorte, type ConfigCortes, type CorteTira, type GrupoCortes, type PlanCortes, type Tira } from '../pricing/cortes';
import { formatoMedida, formatoMoneda } from '../state/useCotizacion';

const cm = (n: number) => n.toFixed(1);
const pct = (parte: number, total: number) => (total > 0 ? `${((parte / total) * 100).toFixed(1)}%` : '0%');
const ANGULO = { '45': '45° / 45°', '90': '90° / 90°', '45-90': '45° / 90°' };

/** Resultado del plan. Se usa igual en pantalla y en el PDF. */
export function PlanDeCortes({ plan, config, compra }: { plan: PlanCortes; config: ConfigCortes; compra?: CostoCompra | null }) {
  const costoDe = (g: GrupoCortes) => compra?.perfiles.find((p) => p.perfil === g.perfil && p.color === g.color)?.comprado;
  const compras = plan.grupos.filter((g) => g.comprar.length > 0);
  const noCaben = plan.grupos.flatMap((g) => g.noCaben.map((p) => ({ ...p, perfil: g.perfil })));
  return (
    <div className="plan">
      {noCaben.length > 0 && (
        <div className="aviso aviso-rojo">
          <strong>Estas piezas no caben en ninguna tira y no están en el plan:</strong>
          <ul>
            {noCaben.map((p, i) => (
              <li key={i}>
                {p.cantidad} × {cm(p.largo)} cm, {p.perfil}, {p.color} ({p.ventana}, {p.uso.toLowerCase()})
              </li>
            ))}
          </ul>
        </div>
      )}

      <dl className="resumen-plan">
        <div>
          <dt>Tiras por comprar</dt>
          <dd>{plan.nuevas}</dd>
        </div>
        <div>
          <dt>Sobrantes usados</dt>
          <dd>{plan.sobrantesUsados}</dd>
        </div>
        <div>
          <dt>Merma</dt>
          <dd>
            {pct(plan.merma, plan.enTiras)} <small>{formatoMedida(plan.merma)}</small>
          </dd>
        </div>
        <div>
          <dt>Retazos para guardar</dt>
          <dd>{formatoMedida(plan.enRetazos)}</dd>
        </div>
      </dl>

      {compras.length > 0 && (
        <>
          <h3>Lista de compra</h3>
          <table className="tabla">
            <thead>
              <tr>
                <th>Perfil</th>
                <th>Color</th>
                <th className="num">Tiras</th>
                {compra && <th className="num">Costo</th>}
              </tr>
            </thead>
            <tbody>
              {compras.map((g) => (
                <tr key={g.perfil + g.color}>
                  <td>{g.perfil}</td>
                  <td>{g.color}</td>
                  <td className="num">{g.comprar.map((c) => `${c.cantidad} de ${formatoMedida(c.largo)}`).join(' + ')}</td>
                  {compra && <td className="num">{formatoMoneda(costoDe(g) ?? 0)}</td>}
                </tr>
              ))}
            </tbody>
            {compra && (
              <tfoot>
                <tr>
                  <td colSpan={3} className="num">
                    Total de perfiles por comprar
                  </td>
                  <td className="num">
                    <strong>{formatoMoneda(compra.comprado)}</strong>
                  </td>
                </tr>
              </tfoot>
            )}
          </table>
        </>
      )}

      <h3>Cortes</h3>
      <p className="muted small">
        Medidas en cm, punta a punta por el lado largo del inglete. Incluye {config.disco} mm de disco por corte
        {config.despunte > 0 && ` y ${config.despunte} cm de despunte al inicio de cada tira nueva`}.
      </p>
      {plan.grupos.map((g) => (
        <Grupo key={g.perfil + g.color} g={g} config={config} />
      ))}
    </div>
  );
}

function Grupo({ g, config }: { g: GrupoCortes; config: ConfigCortes }) {
  if (!g.tiras.length) return null;
  const maximo = Math.max(...g.tiras.map((t) => t.largo));
  let n = 0;
  return (
    <section className="grupo-cortes">
      <h4>
        {g.perfil}, {g.color}
        <span className="muted">merma {pct(g.merma, g.enTiras)}</span>
      </h4>
      {g.tiras.map((t, i) => {
        const desde = n + 1;
        n += t.repetir;
        return (
          <div className="tira" key={i}>
            <div className="tira-titulo">
              <strong>{t.repetir > 1 ? `Tiras ${desde} a ${n}` : `Tira ${desde}`}</strong>
              <span>
                {t.sobrante ? 'Sobrante' : 'Nueva'} de {formatoMedida(t.largo)}
                {t.repetir > 1 && `, cortar ${t.repetir} iguales`}
              </span>
              <span className="tira-resto">
                {t.resto < 0.05 ? 'Sin resto' : t.restoUtil ? `Guardar retazo de ${cm(t.resto)} cm` : `Merma de ${cm(t.resto)} cm`}
              </span>
            </div>
            <Dibujo t={t} config={config} ancho={(t.largo / maximo) * 100} />
            <ol className="cortes">
              {juntar(t.cortes).map((c, j) => (
                <li key={j}>
                  <strong>
                    {c.cantidad} × {cm(c.largo)}
                  </strong>{' '}
                  {ANGULO[c.corte]} <span className="muted">{c.ventana} {c.uso.toLowerCase()}</span>
                </li>
              ))}
            </ol>
          </div>
        );
      })}
    </section>
  );
}

const juntar = (cortes: CorteTira[]) => {
  const salida: (CorteTira & { cantidad: number })[] = [];
  for (const c of cortes) {
    const u = salida[salida.length - 1];
    if (u && u.largo === c.largo && u.corte === c.corte && u.ventana === c.ventana && u.uso === c.uso) u.cantidad++;
    else salida.push({ ...c, cantidad: 1 });
  }
  return salida;
};

const ALTO = 34;
const BISEL = 9;

/** Tira a escala, con los ingletes dibujados. */
function Dibujo({ t, config, ancho }: { t: Tira; config: ConfigCortes; ancho: number }) {
  const W = ancho * 10;
  const e = W / t.largo;
  let x = t.sobrante ? 0 : config.despunte * e;
  return (
    <svg className="dibujo" viewBox={`0 0 ${W} ${ALTO}`} style={{ width: `${ancho}%` }} aria-hidden="true">
      <rect x={0.5} y={0.5} width={W - 1} height={ALTO - 1} className="dibujo-tira" />
      {t.cortes.map((c, i) => {
        const a = x;
        const w = c.largo * e;
        x += w + (perdidaPorCorte(config.disco, c.corte) / 100) * e;
        const b = Math.min(BISEL, w / 3);
        const izq = c.corte === '90' ? 0 : b;
        const der = c.corte === '45' ? b : 0;
        return (
          <g key={i}>
            <polygon className="dibujo-pieza" points={`${a},1 ${a + w},1 ${a + w - der},${ALTO - 1} ${a + izq},${ALTO - 1}`} />
            {w > 34 && (
              <text x={a + w / 2} y={w > 46 ? 15 : 21} className="dibujo-medida">
                {cm(c.largo)}
              </text>
            )}
            {w > 46 && (
              <text x={a + w / 2} y={28} className="dibujo-clave">
                {c.ventana}
              </text>
            )}
          </g>
        );
      })}
      {t.restoUtil && W - x > 60 && (
        <text x={(x + W) / 2} y={21} className="dibujo-clave">
          retazo {cm(t.resto)}
        </text>
      )}
    </svg>
  );
}
