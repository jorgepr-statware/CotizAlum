import type { CostoCompra } from '../pricing/compra';
import { formatoMoneda } from '../state/useCotizacion';

/** Comparación del costo de la obra: perfiles por centímetro usado vs. tiras enteras del plan de cortes. */
export function CostoCompraResumen({ c, titulo = 'Costo comprando tiras enteras' }: { c: CostoCompra | null; titulo?: string }) {
  if (!c)
    return (
      <p className="vacio" role="status">
        Calculando costo con perfiles comprados…
      </p>
    );
  const pct = c.perfilesLineal > 0 ? ` (${((c.merma / c.perfilesLineal) * 100).toFixed(1)}% más en perfiles)` : '';
  return (
    <section className="costo-compra">
      <h3>{titulo}</h3>
      <p className="muted small">Según la lista de compra del plan de cortes (tiras, disco y sobrantes de la pestaña de cortes). Las tiras de otro largo se cobran proporcional a la de 6.10.</p>
      {c.incompleto && <p className="aviso">Algún perfil no tiene precio: este costo está incompleto.</p>}
      <table className="tabla">
        <tbody>
          <tr>
            <td>Perfiles por centímetro usado</td>
            <td className="num">{formatoMoneda(c.perfilesLineal)}</td>
          </tr>
          <tr>
            <td>
              Perfiles en tiras enteras
              {c.sobrantes > 0 && (
                <small className="nota">
                  {formatoMoneda(c.comprado)} por comprar + {formatoMoneda(c.sobrantes)} en sobrantes de inventario
                </small>
              )}
            </td>
            <td className="num">{formatoMoneda(c.perfilesCompra)}</td>
          </tr>
          <tr>
            <td>Costo de la merma{pct}</td>
            <td className="num">{formatoMoneda(c.merma)}</td>
          </tr>
          <tr>
            <td>Vidrio y aditamentos</td>
            <td className="num">{formatoMoneda(c.otros)}</td>
          </tr>
          <tr className="tabla-subtotal">
            <td>Costo de la obra por centímetro usado</td>
            <td className="num">{formatoMoneda(c.totalLineal)}</td>
          </tr>
          <tr className="tabla-subtotal costo-compra-total">
            <td>
              Costo de la obra comprando tiras enteras
              {c.sobrantes > 0 && <small className="nota">Ahorro por usar inventario: {formatoMoneda(c.sobrantes)}. Pagas al proveedor {formatoMoneda(c.totalCompra - c.sobrantes)}.</small>}
            </td>
            <td className="num">{formatoMoneda(c.totalCompra)}</td>
          </tr>
        </tbody>
      </table>
    </section>
  );
}
