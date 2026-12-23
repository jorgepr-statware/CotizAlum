import marca from '../assets/marca-aluman.png';
import { getTipo, partesProducto } from '../pricing/catalog';
import { importeConLetra, type ConfigVenta, type TotalesVenta } from '../pricing/venta';
import { formatoMoneda, type Cotizacion } from '../state/useCotizacion';
import { DibujoVentana } from './DibujoVentana';

export const EMPRESA = { telefono: '331 201 9901', correo: 'ventanasaluman@yahoo.com' };

const fechaLarga = (d: Date) => d.toLocaleDateString('es-MX', { day: 'numeric', month: 'long', year: 'numeric' });

/** Valor común a todas las ventanas, o "Varios". */
const comun = (valores: string[]) => {
  const unicos = [...new Set(valores.filter(Boolean))];
  return unicos.length === 1 ? unicos[0] : unicos.length ? 'Varios' : '';
};

/** Condiciones: MAYÚSCULAS = título, "-" o "•" = viñeta, línea vacía = separación. */
function Condiciones({ texto }: { texto: string }) {
  const bloques: React.ReactNode[] = [];
  let vinetas: string[] = [];
  const cerrar = () => {
    if (vinetas.length) bloques.push(<ul key={bloques.length}>{vinetas.map((v, i) => <li key={i}>{v}</li>)}</ul>);
    vinetas = [];
  };
  for (const cruda of texto.split('\n')) {
    const linea = cruda.trim();
    if (/^[-•]\s*/.test(linea)) {
      vinetas.push(linea.replace(/^[-•]\s*/, ''));
      continue;
    }
    cerrar();
    if (!linea) continue;
    const esTitulo = linea.length < 60 && linea === linea.toUpperCase() && /[A-ZÁÉÍÓÚÑ]/.test(linea);
    bloques.push(esTitulo ? <h3 key={bloques.length}>{linea}</h3> : <p key={bloques.length}>{linea}</p>);
  }
  cerrar();
  return <>{bloques}</>;
}

interface Props {
  obra: Cotizacion;
  venta: ConfigVenta;
  totales: TotalesVenta;
}

/** Cotización para imprimir o guardar como PDF. Solo se ve al imprimir. */
export function HojaCotizacion({ obra, venta, totales }: Props) {
  const hoy = new Date();
  const vence = new Date(hoy);
  vence.setDate(vence.getDate() + Math.max(0, venta.vigenciaDias));
  const partes = obra.items.map((i) => {
    const tipo = getTipo(i.tipoId);
    return tipo ? partesProducto(tipo, { ...i.datos, width: i.width, height: i.height }) : null;
  });
  const color = comun(partes.map((p) => p?.color ?? ''));
  const cristal = comun(partes.map((p) => p?.cristal ?? ''));
  const porId = new Map(totales.lineas.map((l) => [l.id, l]));
  const conUbicacion = obra.items.some((i) => i.ubicacion);

  return (
    <section className="print-only cot-pdf">
      <img className="cot-marca-agua" src={marca} alt="" />

      <header className="cot-encabezado">
        <img className="cot-logo" src={marca} alt="Aluman Ventanas" />
        <div className="cot-contacto">
          <div>Tel. {EMPRESA.telefono}</div>
          <div>{EMPRESA.correo}</div>
        </div>
        <div className="cot-folio">
          <strong>Cotización {venta.folio}</strong>
          <span>{fechaLarga(hoy)}</span>
          {venta.vigenciaDias > 0 && <span>Vigencia: {venta.vigenciaDias} días, hasta el {fechaLarga(vence)}</span>}
        </div>
      </header>

      <div className="cot-datos">
        {[
          ['Obra', obra.nombre],
          ['Cliente', obra.cliente],
          ['Acabado', color],
          ['Cristal', cristal],
        ]
          .filter(([, v]) => v)
          .map(([k, v]) => (
            <div key={k}>
              <span>{k}</span>
              <strong>{v}</strong>
            </div>
          ))}
      </div>

      <table className="cot-tabla">
        <thead>
          <tr>
            <th className="cot-clave">Clave</th>
            {conUbicacion && <th className="cot-ubicacion">Ubicación</th>}
            <th className="cot-dibujo">Ventana</th>
            <th>Descripción</th>
            <th className="num">Pzas</th>
            <th className="num">P. unitario</th>
            <th className="num">Importe</th>
          </tr>
        </thead>
        <tbody>
          {obra.items.map((i, n) => {
            const p = partes[n];
            const l = porId.get(i.id)!;
            const detalle = [
              'Suministro e instalación',
              p?.cristal && cristal === 'Varios' ? `cristal ${p.cristal}` : '',
              p?.color && color === 'Varios' ? `aluminio ${p.color.toLowerCase()}` : '',
              p?.mosquitero ?? '',
              p?.duo ?? '',
            ].filter(Boolean);
            return (
              <tr key={i.id}>
                <td className="cot-clave">V{n + 1}</td>
                {conUbicacion && <td className="cot-ubicacion">{i.ubicacion}</td>}
                <td className="cot-dibujo">
                  <DibujoVentana tipoId={i.tipoId} width={i.width} height={i.height} datos={i.datos} />
                </td>
                <td>
                  <strong>{p ? `${p.titulo} · ${p.serie}` : i.nombre}</strong>
                  <span className="cot-detalle">{detalle.join(' · ')}</span>
                </td>
                <td className="num">{i.cantidad}</td>
                <td className="num">{formatoMoneda(l.unitario)}</td>
                <td className="num">{formatoMoneda(l.importe)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>

      <div className="cot-cierre">
        <div className="cot-letra">
          <span>Son:</span> ({importeConLetra(totales.total)})
          {obra.notas && <p className="cot-notas">Notas: {obra.notas}</p>}
        </div>
        <dl className="cot-totales">
          <div>
            <dt>Subtotal</dt>
            <dd>{formatoMoneda(totales.subtotal)}</dd>
          </div>
          {totales.descuento > 0 && (
            <div className="cot-descuento">
              <dt>Descuento especial{venta.descuento.modo === 'porcentaje' ? ` (${venta.descuento.valor}%)` : ''}</dt>
              <dd>−{formatoMoneda(totales.descuento)}</dd>
            </div>
          )}
          {venta.iva && (
            <div>
              <dt>IVA 16%</dt>
              <dd>{formatoMoneda(totales.iva)}</dd>
            </div>
          )}
          <div className="cot-total">
            <dt>Total</dt>
            <dd>{formatoMoneda(totales.total)}</dd>
          </div>
        </dl>
      </div>

      <div className="cot-condiciones">
        <Condiciones texto={venta.condiciones} />
        <div className="cot-firmas">
          <div className="cot-firma">
            <span>Atentamente</span>
            <div className="cot-firma-linea" />
            <strong>{venta.firma}</strong>
            <small>Aluman Ventanas</small>
          </div>
          <div className="cot-firma">
            <span>Acepto la cotización</span>
            <div className="cot-firma-linea" />
            <strong>{obra.cliente || '\u00a0'}</strong>
            <small>Nombre, firma y fecha del cliente</small>
          </div>
        </div>
      </div>

      <footer className="cot-pie">
        Aluman Ventanas · Tel. {EMPRESA.telefono} · {EMPRESA.correo}
      </footer>
    </section>
  );
}
