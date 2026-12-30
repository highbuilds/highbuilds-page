// What the HighBOS configurator (/highbos, HighbosPricing.astro) hands to the
// contact form on the home page: kept in this tab's sessionStorage so the
// selection never travels in the URL.
export const QUOTE_KEY = 'hb:highbos-quote';

export interface HighbosQuote {
  /** Typed by the visitor; may be empty. */
  business: string;
  /** Name of the starting point. */
  start: string;
  /** Names of the modules on top of the base. */
  modules: string[];
  users: number;
  locations: number;
  /** Documents per month, already formatted; null without e-invoicing. */
  documents: string | null;
  /** Monthly total, already formatted ("$49.600"). */
  total: string;
}

/** The selection as the lines of a message. */
export function quoteLines(q: HighbosQuote): string[] {
  return [
    `Tipo de negocio: ${q.business || 'sin indicar'}`,
    `Punto de partida: ${q.start}`,
    `Módulos: ${q.modules.length ? q.modules.join(', ') : 'solo la base'}`,
    `Usuarios: ${q.users}`,
    `Sedes: ${q.locations}`,
    `Documentos electrónicos al mes: ${q.documents ?? 'sin facturación electrónica'}`,
    `Total al mes: ${q.total} (COP)`,
  ];
}

/** Reads what the configurator left, or null (nothing there, or not the shape expected). */
export function readQuote(): HighbosQuote | null {
  try {
    const q = JSON.parse(sessionStorage.getItem(QUOTE_KEY) ?? 'null');
    const ok =
      q &&
      typeof q.business === 'string' &&
      typeof q.start === 'string' &&
      Array.isArray(q.modules) &&
      q.modules.every((m: unknown) => typeof m === 'string') &&
      typeof q.users === 'number' &&
      typeof q.locations === 'number' &&
      (q.documents === null || typeof q.documents === 'string') &&
      typeof q.total === 'string';
    return ok ? (q as HighbosQuote) : null;
  } catch {
    return null;
  }
}
