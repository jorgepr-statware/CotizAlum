import { getTipo } from '../pricing/catalog';
import { altosModulos, modulosDe } from '../pricing/compuesta';
import { anchosBandera, lateralDe } from '../pricing/bandera';
import { ALTURA_INTERMEDIO, ANCHO_DUELA, ordenHojas, tablerosPuerta } from '../pricing/formulas';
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

  /** Puerta por tableros: vidrio en azul, duela rayada, intermedios, zoclo, chapa y bisagras. */
  const dibujarPuerta = (datos: Record<string, unknown>, width: number, height: number, ix: number, iy: number, iw: number, ih: number, k: string): React.ReactNode => {
    const tableros = tablerosPuerta({ ...datos, width, height });
    const esc = height > 0 ? ih / height : 0;
    const chapaDerecha = datos.ladoChapa !== 'izquierda';
    const xChapa = chapaDerecha ? ix + iw - Math.max(2, iw * 0.1) : ix + Math.max(2, iw * 0.1);
    const xBisagra = chapaDerecha ? ix - marco / 2 : ix + iw + marco / 2;
    const yChapa = iy + ih - Math.min(ih * 0.9, ALTURA_INTERMEDIO * esc);
    let y = iy + ih;
    const partes = tableros.map((t, i) => {
      const th = Math.max(0, t.alto) * esc;
      y -= th;
      const rayas = t.tipo === 'duela' ? Math.min(40, Math.ceil(t.alto / ANCHO_DUELA - 1e-9)) : 0;
      return (
        <g key={`${k}t${i}`}>
          <rect x={ix} y={y} width={iw} height={th} fill={t.tipo === 'vidrio' ? VIDRIO : 'white'} stroke={AZUL} strokeWidth={0.8} />
          {Array.from({ length: Math.max(0, rayas - 1) }, (_, r) => {
            const yr = y + th - ((r + 1) * th) / rayas;
            return <line key={r} x1={ix} x2={ix + iw} y1={yr} y2={yr} stroke={AZUL} strokeWidth={0.4} opacity={0.6} />;
          })}
          {i > 0 && <line x1={ix} x2={ix + iw} y1={y + th} y2={y + th} stroke={AZUL} strokeWidth={1.6} />}
        </g>
      );
    });
    const ap = chapaDerecha ? ix + iw : ix;
    const bi = chapaDerecha ? ix : ix + iw;
    return (
      <>
        {partes}
        <rect x={ix} y={iy + ih - Math.max(2.5, ih * 0.06)} width={iw} height={Math.max(2.5, ih * 0.06)} fill={AZUL} opacity={0.35} />
        <path d={`M${bi} ${iy} L${ap} ${iy + ih / 2} L${bi} ${iy + ih}`} stroke={AZUL} strokeWidth={0.6} fill="none" strokeDasharray="3 2" opacity={0.7} />
        <rect x={xChapa - 1} y={yChapa - 2.5} width={2} height={5} rx={0.6} fill={AZUL} />
        {[0.08, 0.36, 0.64, 0.92].map((f) => (
          <rect key={f} x={xBisagra - 1} y={iy + ih * f - 2} width={2} height={4} fill={AZUL} />
        ))}
      </>
    );
  };

  /** Interior de un producto (o de un módulo) dentro de un rectángulo. */
  const dibujar = (tipoId: string, datos: Record<string, unknown>, width: number, height: number, ix: number, iy: number, iw: number, ih: number, k = ''): React.ReactNode => {
    const icono = getTipo(tipoId)?.icono;
    let interior: React.ReactNode = null;

    if (icono === 'compuesta') {
      // De abajo hacia arriba, con una línea gruesa entre módulos
      const mods = modulosDe(datos);
      const altos = altosModulos({ ...datos, width, height });
      const total = altos.reduce((a, b) => a + Math.max(0, b), 0) || 1;
      let y = iy + ih;
      interior = mods.map((m, i) => {
        const mh = (Math.max(0, altos[i]) / total) * ih;
        y -= mh;
        return (
          <g key={`${k}m${i}`}>
            {dibujar(m.tipoId, m.datos, width, altos[i], ix, y, iw, mh, `${k}m${i}`)}
            {i > 0 && <line x1={ix - marco} x2={ix + iw + marco} y1={y + mh} y2={y + mh} stroke={AZUL} strokeWidth={marco} />}
          </g>
        );
      });
    } else if (icono === 'corrediza' || icono === 'oxxo' || icono === 'puerta-corrediza') {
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
          <g key={`${k}${i}`}>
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
    } else if (icono === 'bandera') {
      // Puerta y, al lado, el fijo o la ventana con su ancho real
      const l = lateralDe(datos);
      const { lateral } = anchosBandera({ ...datos, width, height });
      const lw = width > 0 ? Math.min(iw, Math.max(0, (lateral / width) * iw)) : 0;
      const derecha = datos.ladoLateral !== 'izquierda';
      const px = derecha ? ix : ix + lw;
      const lx = derecha ? ix + iw - lw : ix;
      const xDiv = derecha ? ix + iw - lw : ix + lw;
      interior = (
        <>
          {dibujarPuerta(datos, width - lateral, height, px, iy, iw - lw, ih, `${k}p`)}
          {l && dibujar(l.tipoId, l.datos, lateral, height, lx, iy, lw, ih, `${k}l`)}
          <line x1={xDiv} x2={xDiv} y1={iy - marco} y2={iy + ih + marco} stroke={AZUL} strokeWidth={marco} />
        </>
      );
    } else if (icono === 'puerta-abatible' && ('tipoPuerta' in datos || 'intermedio' in datos)) {
      interior = dibujarPuerta(datos, width, height, ix, iy, iw, ih, k);
    } else if (icono === 'puerta-abatible') {
      // Puerta 2500: travesaño a media hoja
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
    return interior;
  };
  const interior = dibujar(tipoId, datos, width, height, x0 + marco, y0 + marco, w - 2 * marco, h - 2 * marco);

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
