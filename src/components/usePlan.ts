import { useEffect, useState } from 'react';
import { planearCortes, type ConfigCortes, type PlanCortes } from '../pricing/cortes';
import type { DesgloseObra } from '../pricing/obra';

/** Calcula el plan de cortes fuera del render: en obras grandes puede tardar un par de segundos. */
export function usePlan(piezas: DesgloseObra['piezas'], config: ConfigCortes, activo = true) {
  const [plan, setPlan] = useState<PlanCortes | null>(null);
  useEffect(() => {
    setPlan(null);
    if (!activo) return;
    const t = setTimeout(() => setPlan(planearCortes(piezas, config)), 200);
    return () => clearTimeout(t);
  }, [piezas, config, activo]);
  return plan;
}
