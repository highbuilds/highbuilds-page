// Single source of truth for every price on the site, in Colombian pesos.
// Render them only through src/lib/format.ts.
// HighBOS is modular (no plans): its monthly fee comes from `highbosPricing`
// below. `highbosPlans` is the former fixed-plan table and is not shown.

export type Price =
  | { kind: 'monthly'; amount: number }
  | { kind: 'per-unit-monthly'; amount: number; unit: string }
  | { kind: 'one-time'; amount: number }
  | { kind: 'hourly'; amount: number }
  | { kind: 'from-monthly'; amount: number }
  | { kind: 'custom' };

export type HighbosModuleId =
  | 'crm'
  | 'quotes'
  | 'work-orders'
  | 'inventory'
  | 'e-invoicing'
  | 'finance'
  | 'team'
  | 'pos'
  | 'integrations'
  | 'assistant';

export interface HighbosModule {
  id: HighbosModuleId;
  name: string;
  summary: string;
}

export interface HighbosPlan {
  id: 'basico' | 'esencial' | 'startup' | 'empresa' | 'personalizado';
  name: string;
  price: Price;
  /** null = tailored */
  users: number | null;
  /** null = tailored */
  invoicesPerMonth: number | null;
  /** Sites (sedes). null = tailored */
  locations: number | null;
  /** Companies that can share the account. null = tailored */
  companies: number | null;
  modules: HighbosModuleId[];
  recommended: boolean;
  audience: string;
  support: string;
}

export const highbosModules: HighbosModule[] = [
  {
    id: 'crm',
    name: 'Clientes (CRM)',
    summary: 'Cada cliente con su historial, sus contactos y lo que te ha comprado.',
  },
  {
    id: 'quotes',
    name: 'Cotizaciones',
    summary: 'Arma, envía y sigue cotizaciones. Al aprobarlas pasan a trabajo sin volver a digitar.',
  },
  {
    id: 'work-orders',
    name: 'Órdenes de trabajo',
    summary: 'Quién hace qué, en qué estado va y qué falta para entregar.',
  },
  {
    id: 'inventory',
    name: 'Inventario',
    summary: 'Existencias por bodega, entradas y salidas, y avisos cuando algo se acaba.',
  },
  {
    id: 'e-invoicing',
    name: 'Facturación electrónica DIAN',
    summary: 'Factura desde la orden o la venta, validada ante la DIAN.',
  },
  {
    id: 'finance',
    name: 'Finanzas',
    summary: 'Cartera, gastos y caja, con los datos listos para tu contador.',
  },
  {
    id: 'team',
    name: 'Equipo y asistencia',
    summary: 'Ficha de cada empleado, registro de entrada y salida, y novedades.',
  },
  {
    id: 'pos',
    name: 'Punto de venta (HighPOS)',
    summary: 'Venta en mostrador o a la mesa, con caja, turnos y pantalla de cocina.',
  },
  {
    id: 'integrations',
    name: 'Integraciones',
    summary: 'WhatsApp, respaldo en Google Drive y exportación para tu contador.',
  },
  {
    id: 'assistant',
    name: 'Asistente',
    summary: 'Ayuda para redactar cotizaciones y mensajes, y un resumen de tu día.',
  },
];

/* ---------------- HighBOS: modular pricing ---------------- */

export interface HighbosDocumentBag {
  /** Electronic documents per month. */
  documents: number;
  /** Per month, on top of the e-invoicing module. */
  amount: number;
}

export interface HighbosStartingPoint {
  id: string;
  name: string;
  /** Modules on top of the base. Not a plan: any of them can be removed or added. */
  modules: HighbosModuleId[];
}

/**
 * Every HighBOS amount, per month. The only place where these figures are
 * written: sections, the builder (/highbos/armar) and the totals of the
 * starting points all read from here.
 */
export const highbosPricing = {
  base: { amount: 19_900, users: 2, locations: 1 },
  modules: {
    crm: 9_900,
    quotes: 9_900,
    team: 9_900,
    integrations: 9_900,
    'e-invoicing': 9_900,
    inventory: 19_900,
    finance: 19_900,
    'work-orders': 29_900,
    pos: 29_900,
    assistant: 29_900,
  } satisfies Record<HighbosModuleId, number>,
  /** Modules that only work with others active. */
  requires: { pos: ['inventory', 'e-invoicing'] } as Partial<Record<HighbosModuleId, HighbosModuleId[]>>,
  extraUser: 7_900,
  extraLocation: 19_900,
  /** Electronic documents, on the e-invoicing module. Going over never blocks invoicing. */
  documents: {
    module: 'e-invoicing' as HighbosModuleId,
    included: 100,
    warnAtPercent: 80,
    bags: [
      { documents: 300, amount: 15_000 },
      { documents: 1_000, amount: 55_000 },
      { documents: 2_000, amount: 105_000 },
    ] as HighbosDocumentBag[],
  },
  // A third one, "Comercio", exists and is not shown yet.
  startingPoints: [
    { id: 'servicios', name: 'Servicios', modules: ['crm', 'quotes', 'e-invoicing'] },
    { id: 'taller', name: 'Taller', modules: ['crm', 'quotes', 'e-invoicing', 'work-orders'] },
  ] as HighbosStartingPoint[],
};

const highbosModuleName = (id: HighbosModuleId) => highbosModules.find((m) => m.id === id)!.name;

/** `modules` plus the ones they need, without repeats. */
export function withRequiredModules(modules: HighbosModuleId[]): HighbosModuleId[] {
  return [...new Set(modules.flatMap((m) => [m, ...(highbosPricing.requires[m] ?? [])]))];
}

/** Monthly fee: the base plus each module (and the ones it needs). */
export function highbosMonthly(modules: HighbosModuleId[]): number {
  return withRequiredModules(modules).reduce(
    (sum, m) => sum + highbosPricing.modules[m],
    highbosPricing.base.amount,
  );
}

/** What a module brings or needs beyond its summary, or undefined. */
export function highbosModuleNote(id: HighbosModuleId): string | undefined {
  const needs = highbosPricing.requires[id];
  if (needs) return `Necesita ${needs.map(highbosModuleName).join(' y ')}.`;
  if (id === 'crm') return 'Incluye Networking.';
  if (id === highbosPricing.documents.module)
    return `Incluye ${highbosPricing.documents.included} documentos al mes.`;
  if (id === 'assistant') return 'Con tope de uso mensual.';
  return undefined;
}

/* ---------------- Former fixed plans (not shown) ---------------- */

const ALL_MODULES: HighbosModuleId[] = highbosModules.map((m) => m.id);
const BASICO: HighbosModuleId[] = ['quotes', 'e-invoicing'];
const ESENCIAL: HighbosModuleId[] = [...BASICO, 'crm', 'work-orders'];
const STARTUP: HighbosModuleId[] = [...ESENCIAL, 'inventory', 'finance', 'team'];
const EMPRESA: HighbosModuleId[] = [...STARTUP, 'pos', 'integrations', 'assistant'];

export const highbosPlans: HighbosPlan[] = [
  {
    id: 'basico',
    name: 'Básico',
    price: { kind: 'monthly', amount: 89_900 },
    users: 1,
    invoicesPerMonth: 100,
    locations: 1,
    companies: 1,
    modules: BASICO,
    recommended: false,
    audience: 'Para independientes y negocios que solo necesitan cotizar y facturar.',
    support: 'Correo',
  },
  {
    id: 'esencial',
    name: 'Esencial',
    price: { kind: 'monthly', amount: 189_900 },
    users: 3,
    invoicesPerMonth: 300,
    locations: 1,
    companies: 1,
    modules: ESENCIAL,
    recommended: false,
    audience: 'Para negocios que empiezan a ordenar su operación.',
    support: 'Chat y correo',
  },
  {
    id: 'startup',
    name: 'Startup',
    price: { kind: 'monthly', amount: 349_900 },
    users: 8,
    invoicesPerMonth: 1_000,
    locations: 2,
    companies: 1,
    modules: STARTUP,
    recommended: true,
    audience: 'Para equipos que necesitan toda la operación conectada.',
    support: 'Chat, correo y WhatsApp',
  },
  {
    id: 'empresa',
    name: 'Empresa',
    price: { kind: 'monthly', amount: 649_900 },
    users: 20,
    invoicesPerMonth: 2_000,
    locations: 5,
    companies: 3,
    modules: EMPRESA,
    recommended: false,
    audience: 'Para empresas con más gente, sedes e integraciones. Incluye HighPOS.',
    support: 'Prioritario',
  },
  {
    id: 'personalizado',
    name: 'Personalizado',
    price: { kind: 'custom' },
    users: null,
    invoicesPerMonth: null,
    locations: null,
    companies: null,
    modules: ALL_MODULES,
    recommended: false,
    audience: 'Para empresas con necesidades propias.',
    support: 'Gerente de cuenta',
  },
];

export const highbosOverageNote =
  'Si llegas al tope de facturas o usuarios, no te bloqueamos: sigues trabajando y te avisamos para ajustar el plan.';

/** HighBOS plans that already bring HighPOS (the `pos` module). */
export const highbosPlansWithPos = highbosPlans.filter((p) => p.modules.includes('pos'));

export interface HighposPlan {
  id: 'mostrador' | 'restaurante' | 'sedes';
  name: string;
  price: Price;
  /** null = tailored */
  locations: number | null;
  recommended: boolean;
  audience: string;
  support: string;
}

// HighPOS on its own, per site (local) with its first register (caja)
// included; each extra register is highposExtraRegister. Inside HighBOS it
// comes with the Empresa and Personalizado plans; the other plans add it.
export const highposPlans: HighposPlan[] = [
  {
    id: 'mostrador',
    name: 'Mostrador',
    price: { kind: 'per-unit-monthly', amount: 119_900, unit: 'local' },
    locations: 1,
    recommended: false,
    audience: 'Para cafeterías, panaderías y comidas rápidas que venden en mostrador.',
    support: 'Chat y correo',
  },
  {
    id: 'restaurante',
    name: 'Restaurante',
    price: { kind: 'per-unit-monthly', amount: 169_900, unit: 'local' },
    locations: 1,
    recommended: true,
    audience: 'Para restaurantes y bares con mesas, meseros y cocina por estaciones.',
    support: 'Chat, correo y WhatsApp',
  },
  {
    id: 'sedes',
    name: 'Varias sedes',
    price: { kind: 'custom' },
    locations: null,
    recommended: false,
    audience: 'Para cadenas y negocios con más de un local.',
    support: 'Prioritario, con puesta en marcha',
  },
];

/** Each register beyond the one a site includes. */
export const highposExtraRegister: Price = { kind: 'per-unit-monthly', amount: 39_900, unit: 'caja' };

/** The cheapest HighPOS plan, for "desde" labels. */
export const highpos: { name: 'HighPOS'; price: Price } = {
  name: 'HighPOS',
  price: highposPlans[0].price,
};

export interface AdvisoryOption {
  id: 'diagnostico' | 'consultoria' | 'acompanamiento';
  name: string;
  summary: string;
  price: Price;
}

export const advisory: AdvisoryOption[] = [
  {
    id: 'diagnostico',
    name: 'Diagnóstico',
    summary: 'Revisamos cómo usa tu negocio la tecnología y te entregamos un plan concreto.',
    price: { kind: 'one-time', amount: 490_000 },
  },
  {
    id: 'consultoria',
    name: 'Consultoría por horas',
    summary: 'Para una decisión puntual: qué herramienta elegir, cómo ordenar un proceso.',
    price: { kind: 'hourly', amount: 180_000 },
  },
  {
    id: 'acompanamiento',
    name: 'Acompañamiento mensual',
    summary: 'Somos tu área de tecnología externa, con reuniones y seguimiento cada mes.',
    price: { kind: 'from-monthly', amount: 1_500_000 },
  },
];

/**
 * HighPOS prices are not public yet (Kevin, 2026-12-25): where a price would
 * show, the site says this and sends to a demo, and /highpos/armar redirects
 * to the plans section meanwhile (public/_redirects). The home page still
 * uses it for HighBOS; /highbos shows `highbosPricing`.
 */
export const pricesSoon = {
  label: 'Próximamente',
  note: 'Por ahora solo con demo. Contáctanos.',
} as const;
