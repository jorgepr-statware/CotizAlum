import type { IconoProducto as Icono } from '../pricing/types';

/** Esquemas simples (vista frontal) de cada tipo de producto. */
export function IconoProducto({ icono, size = 72 }: { icono: Icono; size?: number }) {
  const s = { fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const };
  const vidrio = { fill: 'var(--glass)', stroke: 'none' };
  const flecha = (x1: number, x2: number, y: number) => (
    <g {...s} strokeWidth={1.6}>
      <line x1={x1} y1={y} x2={x2} y2={y} />
      <polyline points={`${x2 + (x2 > x1 ? -4 : 4)},${y - 3} ${x2},${y} ${x2 + (x2 > x1 ? -4 : 4)},${y + 3}`} />
    </g>
  );

  let contenido: React.ReactNode;
  switch (icono) {
    case 'corrediza':
      contenido = (
        <>
          <rect x={6} y={10} width={52} height={44} {...vidrio} />
          <rect x={6} y={10} width={52} height={44} {...s} />
          <line x1={32} y1={10} x2={32} y2={54} {...s} />
          {flecha(12, 26, 32)}
        </>
      );
      break;
    case 'oxxo':
      contenido = (
        <>
          <rect x={4} y={10} width={56} height={44} {...vidrio} />
          <rect x={4} y={10} width={56} height={44} {...s} />
          <line x1={18} y1={10} x2={18} y2={54} {...s} />
          <line x1={32} y1={10} x2={32} y2={54} {...s} />
          <line x1={46} y1={10} x2={46} y2={54} {...s} />
          {flecha(29, 21, 32)}
          {flecha(35, 43, 32)}
        </>
      );
      break;
    case 'bandera':
      contenido = (
        <>
          <rect x={4} y={6} width={56} height={52} {...vidrio} />
          <rect x={4} y={6} width={56} height={52} {...s} />
          <line x1={28} y1={6} x2={28} y2={58} {...s} strokeWidth={3} />
          <line x1={4} y1={30} x2={28} y2={30} {...s} />
          <circle cx={24} cy={36} r={1.6} fill="currentColor" />
          <line x1={44} y1={6} x2={44} y2={58} {...s} />
          {flecha(34, 41, 32)}
        </>
      );
      break;
    case 'compuesta':
      contenido = (
        <>
          <rect x={8} y={6} width={48} height={52} {...vidrio} />
          <rect x={8} y={6} width={48} height={52} {...s} />
          <line x1={8} y1={40} x2={56} y2={40} {...s} strokeWidth={3} />
          <line x1={32} y1={6} x2={32} y2={40} {...s} />
          {flecha(14, 26, 23)}
        </>
      );
      break;
    case 'fijo':
      contenido = (
        <>
          <rect x={8} y={10} width={48} height={44} {...vidrio} />
          <rect x={8} y={10} width={48} height={44} {...s} />
          <rect x={12} y={14} width={40} height={36} {...s} strokeWidth={1} />
        </>
      );
      break;
    case 'abatible':
      contenido = (
        <>
          <rect x={12} y={10} width={40} height={44} {...vidrio} />
          <rect x={12} y={10} width={40} height={44} {...s} />
          <polyline points="52,10 12,32 52,54" {...s} strokeWidth={1.2} strokeDasharray="3 3" />
        </>
      );
      break;
    case 'proyeccion':
      contenido = (
        <>
          <rect x={8} y={14} width={48} height={36} {...vidrio} />
          <rect x={8} y={14} width={48} height={36} {...s} />
          <polyline points="8,50 32,14 56,50" {...s} strokeWidth={1.2} strokeDasharray="3 3" />
        </>
      );
      break;
    case 'puerta-abatible':
      contenido = (
        <>
          <rect x={18} y={4} width={28} height={56} {...vidrio} />
          <rect x={18} y={4} width={28} height={56} {...s} />
          <rect x={18} y={52} width={28} height={8} {...s} fill="currentColor" fillOpacity={0.15} />
          <circle cx={41} cy={32} r={1.8} fill="currentColor" />
          <polyline points="46,4 18,32 46,60" {...s} strokeWidth={1.2} strokeDasharray="3 3" />
        </>
      );
      break;
    case 'puerta-corrediza':
      contenido = (
        <>
          <rect x={6} y={4} width={52} height={56} {...vidrio} />
          <rect x={6} y={4} width={52} height={56} {...s} />
          <line x1={32} y1={4} x2={32} y2={60} {...s} />
          {flecha(12, 26, 32)}
        </>
      );
      break;
  }
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      {contenido}
    </svg>
  );
}
