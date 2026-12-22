import { getTipo } from '../pricing/catalog';
import { ordenHojas } from '../pricing/formulas';
import { formatoMedida } from '../state/useCotizacion';

/**
 * Vista frontal de la ventana con sus proporciones reales: hojas fijas (O) y móviles (X) con flecha,
 * abatimiento punteado en batientes y la medida abajo. Solo dibuja: no calcula precios.
 */
interface Props {
  tipoId: string;
  width: number;
  height: number;
  datos: Record<string, unknown>;
  /** Caja máxima del dibujo en px. */
  ancho?: number;
  alto?: number;
}

const AZUL = '#1e4c9a';
const VIDRIO = '#dfeaf7';

export function DibujoVentana({ tipoId, width, height, datos, ancho = 104, alto = 70 }: Props) {
  const tipo = getTipo(tipoId);
  // Espacio para las cotas: alto a la izquierda (texto vertical) y ancho abajo
  const cotaIzq = 13;
  const cotaAbajo = 13;
  const escala = Math.min((ancho - cotaIzq - 3) / width, (alto - cotaAbajo - 3) / height);
  const w = width * escala;
  const h = height * escala;
  const x0 = cotaIzq + (ancho - cotaIzq - 3 - w) / 2;
  const y0 = 2 + (alto - cotaAbajo - 3 - h) / 2;
  const marco = 2.2;

  const flecha = (cx: number, cy: number, dir: number, largo: number) => {
    const l = Math.min(largo, 16) / 2;
    return (
      <path
        d={`M${cx - l * dir} ${cy} H${cx + l * dir} M${cx + (l - 3.5) * dir} ${cy - 3} L${cx + l * dir} ${cy} L${cx + (l - 3.5) * dir} ${cy + 3}`}
        stroke={AZUL}
        strokeWidth={1.1}
        fill="none"
      />
    );
  };

  let interior: React.ReactNode = null;
  const ix = x0 + marco;
  const iy = y0 + marco;
  const iw = w - 2 * marco;
  const ih = h - 2 * marco;
  const icono = tipo?.icono;

  if (icono === 'corrediza' || icono === 'oxxo' || icono === 'puerta-corrediza') {
    const sec = ordenHojas({ ...datos, width, height }, icono === 'oxxo');
    const n = sec.length || 1;
    const hw = iw / n;
    interior = [...sec].map((c, i) => {
      const hx = ix + i * hw;
      let dir = 0;
      if (c === 'X') {
        const izq = sec.lastIndexOf('O', i);
        const der = sec.indexOf('O', i);
        if (izq < 0 && der < 0) dir = i < n / 2 ? 1 : -1;
        else if (izq < 0) dir = 1;
        else if (der < 0) dir = -1;
        else dir = i - izq <= der - i ? -1 : 1;
      }
      return (
        <g key={i}>
          <rect x={hx} y={iy} width={hw} height={ih} fill={VIDRIO} stroke={AZUL} strokeWidth={0.8} />
          {c === 'X' && flecha(hx + hw / 2, iy + ih / 2, dir, hw * 0.7)}
        </g>
      );
    });
  } else if (icono === 'fijo') {
    interior = <rect x={ix} y={iy} width={iw} height={ih} fill={VIDRIO} stroke={AZUL} strokeWidth={0.8} />;
  } else if (icono === 'abatible') {
    const exterior = datos.apertura !== 'interior';
    interior = (
      <>
        <rect x={ix} y={iy} width={iw} height={ih} fill={VIDRIO} stroke={AZUL} strokeWidth={0.8} />
        <path d={`M${ix + iw} ${iy} L${ix} ${iy + ih / 2} L${ix + iw} ${iy + ih}`} stroke={AZUL} strokeWidth={0.8} fill="none" strokeDasharray={exterior ? '3 2' : undefined} />
      </>
    );
  } else if (icono === 'proyeccion') {
    interior = (
      <>
        <rect x={ix} y={iy} width={iw} height={ih} fill={VIDRIO} stroke={AZUL} strokeWidth={0.8} />
        <path d={`M${ix} ${iy + ih} L${ix + iw / 2} ${iy} L${ix + iw} ${iy + ih}`} stroke={AZUL} strokeWidth={0.8} fill="none" strokeDasharray="3 2" />
      </>
    );
  } else if (icono === 'puerta-abatible') {
    interior = (
      <>
        <rect x={ix} y={iy} width={iw} height={ih} fill={VIDRIO} stroke={AZUL} strokeWidth={0.8} />
        <line x1={ix} y1={iy + ih / 2} x2={ix + iw} y2={iy + ih / 2} stroke={AZUL} strokeWidth={1.4} />
        <rect x={ix} y={iy + ih - Math.max(3, ih * 0.08)} width={iw} height={Math.max(3, ih * 0.08)} fill={AZUL} opacity={0.35} />
        <path d={`M${ix + iw} ${iy} L${ix} ${iy + ih / 2} L${ix + iw} ${iy + ih}`} stroke={AZUL} strokeWidth={0.8} fill="none" strokeDasharray="3 2" />
        <circle cx={ix + iw * 0.12} cy={iy + ih * 0.55} r={1.3} fill={AZUL} />
      </>
    );
  } else {
    interior = <rect x={ix} y={iy} width={iw} height={ih} fill={VIDRIO} stroke={AZUL} strokeWidth={0.8} />;
  }

  const yc = y0 + h + 4;
  const xc = x0 - 4;
  const TEXTO = '#1d2327';
  return (
    <svg className="dibujo-ventana" width={ancho} height={alto} viewBox={`0 0 ${ancho} ${alto}`} role="img" aria-label={`${tipo?.nombre ?? 'Ventana'} de ${formatoMedida(width)} por ${formatoMedida(height)}`}>
      <rect x={x0} y={y0} width={w} height={h} fill="white" stroke={AZUL} strokeWidth={marco} />
      {interior}
      <path
        d={`M${x0} ${yc - 2.5} V${yc + 2.5} M${x0 + w} ${yc - 2.5} V${yc + 2.5} M${x0} ${yc} H${x0 + w} M${xc - 2.5} ${y0} H${xc + 2.5} M${xc - 2.5} ${y0 + h} H${xc + 2.5} M${xc} ${y0} V${y0 + h}`}
        stroke="#4a5059"
        strokeWidth={0.7}
      />
      <text x={x0 + w / 2} y={yc + 9.5} textAnchor="middle" fontSize={9} fontWeight={600} fill={TEXTO}>
        {(width / 100).toFixed(2)}
      </text>
      <text x={xc - 3} y={y0 + h / 2} textAnchor="middle" fontSize={9} fontWeight={600} fill={TEXTO} transform={`rotate(-90 ${xc - 3} ${y0 + h / 2})`}>
        {(height / 100).toFixed(2)}
      </text>
    </svg>
  );
}
