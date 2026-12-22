import { getTipo } from '../pricing/catalog';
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

const num = (v: unknown) => (typeof v === 'number' ? v : parseInt(String(v ?? 0), 10) || 0);

/** Orden de las hojas: X = móvil, O = fija. */
export const secuenciaHojas = (fijas: number, moviles: number, oxxo: boolean): string => {
  if (oxxo) {
    const lados = Math.max(0, fijas);
    const izq = Math.ceil(lados / 2);
    return 'O'.repeat(izq) + 'X'.repeat(moviles) + 'O'.repeat(lados - izq);
  }
  if (fijas === 0) return 'X'.repeat(moviles);
  if (fijas === 1) return 'X'.repeat(Math.ceil(moviles / 2)) + 'O' + 'X'.repeat(Math.floor(moviles / 2));
  if (fijas === 2 && moviles >= 1) return 'O' + 'X'.repeat(moviles) + 'O';
  // Más fijas: se alternan empezando por una fija
  let f = fijas;
  let m = moviles;
  let s = '';
  for (let turnoFija = true; f + m > 0; turnoFija = !turnoFija) {
    if ((turnoFija && f > 0) || m === 0) {
      s += 'O';
      f--;
    } else {
      s += 'X';
      m--;
    }
  }
  return s;
};

const AZUL = '#1e4c9a';
const VIDRIO = '#dfeaf7';

export function DibujoVentana({ tipoId, width, height, datos, ancho = 104, alto = 70 }: Props) {
  const tipo = getTipo(tipoId);
  const cota = 14;
  const escala = Math.min((ancho - 4) / width, (alto - cota - 4) / height);
  const w = width * escala;
  const h = height * escala;
  const x0 = (ancho - w) / 2;
  const y0 = 2 + (alto - cota - 4 - h) / 2;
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
    const sec = secuenciaHojas(num(datos.hojasFijas), num(datos.hojasMoviles), icono === 'oxxo');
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

  const yc = y0 + h + 5;
  return (
    <svg className="dibujo-ventana" width={ancho} height={alto} viewBox={`0 0 ${ancho} ${alto}`} role="img" aria-label={`${tipo?.nombre ?? 'Ventana'} de ${formatoMedida(width)} por ${formatoMedida(height)}`}>
      <rect x={x0} y={y0} width={w} height={h} fill="white" stroke={AZUL} strokeWidth={marco} />
      {interior}
      <path d={`M${x0} ${yc - 2.5} V${yc + 2.5} M${x0 + w} ${yc - 2.5} V${yc + 2.5} M${x0} ${yc} H${x0 + w}`} stroke="#8a9099" strokeWidth={0.6} />
      <text x={ancho / 2} y={alto - 1.5} textAnchor="middle" fontSize={8.5} fill="#4a5059">
        {(width / 100).toFixed(2)} × {(height / 100).toFixed(2)}
      </text>
    </svg>
  );
}
