/** Nombres de productos. */

/** "Corrediza" + "XO" = "Corrediza XO"; "Corrediza OXXO" + "OXXXXO" = "Corrediza OXXXXO"; "Abatible" + "Apertura exterior" = "Abatible apertura exterior". */
export const titulo = (nombre: string, config?: string) => {
  if (!config) return nombre;
  if (/^[OX]+$/.test(config)) return `${nombre.replace(/\s+[OX]{2,}$/, '')} ${config}`;
  if (nombre.toUpperCase().includes(config.toUpperCase())) return nombre;
  return `${nombre} ${/[a-z]/.test(config) ? config.charAt(0).toLowerCase() + config.slice(1) : config}`;
};

