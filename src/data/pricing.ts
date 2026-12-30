// Single source of truth for every price on the site, in Colombian pesos.
// Render them only through src/lib/format.ts.
// HighBOS is modular (no plans): its monthly fee comes from `highbosPricing`.
import { formatCount } from '../lib/format';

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
  /** What it brings beyond the summary. */
  note?: string;
}

export const highbosModules: HighbosModule[] = [
  {
    id: 'crm',
    name: 'Clientes (CRM)',
    summary: 'Cada cliente con su historial, sus contactos y lo que te ha comprado.',
    note: 'Incluye Networking.',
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
    note: 'Con tope de uso mensual.',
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
 * Every HighBOS amount, per month, in Colombian pesos. The only place where
 * these figures are written: the configurator on /highbos and the totals of
 * the starting points read from here.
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
  /**
   * Modules that cannot be contracted yet: shown as «Próximamente», never
   * selectable and never added to a total. Take one out of this list the day
   * it can really be delivered to a client.
   */
  comingSoon: ['assistant'] as HighbosModuleId[],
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

export const highbosAvailable = (id: HighbosModuleId) => !highbosPricing.comingSoon.includes(id);

const highbosModule = (id: HighbosModuleId) => highbosModules.find((m) => m.id === id)!;
export const highbosModuleName = (id: HighbosModuleId) => highbosModule(id).name;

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
  const { documents, requires } = highbosPricing;
  const needs = requires[id];
  const parts = [
    highbosModule(id).note,
    id === documents.module && `Incluye ${formatCount(documents.included)} documentos al mes.`,
    needs && `Necesita ${needs.map(highbosModuleName).join(' y ')}.`,
  ].filter(Boolean);
  return parts.length ? parts.join(' ') : undefined;
}

/* ---------------- HighPOS ---------------- */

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
// is the `pos` module.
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
 * to the plans section meanwhile (public/_redirects). HighBOS prices are
 * public: `highbosPricing`.
 */
export const pricesSoon = {
  label: 'Próximamente',
  note: 'Por ahora solo con demo. Contáctanos.',
} as const;
