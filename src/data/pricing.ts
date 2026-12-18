// Single source of truth for every price on the site.
// Prices are provisional, in Colombian pesos. Render them only through src/lib/format.ts.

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
  | 'finance';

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
  modules: HighbosModuleId[];
  recommended: boolean;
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
];

const ALL_MODULES: HighbosModuleId[] = highbosModules.map((m) => m.id);

export const highbosPlans: HighbosPlan[] = [
  {
    id: 'basico',
    name: 'Básico',
    price: { kind: 'monthly', amount: 89_900 },
    users: 1,
    invoicesPerMonth: 100,
    modules: ['crm', 'quotes', 'e-invoicing'],
    recommended: false,
  },
  {
    id: 'esencial',
    name: 'Esencial',
    price: { kind: 'monthly', amount: 189_900 },
    users: 3,
    invoicesPerMonth: 300,
    modules: ['crm', 'quotes', 'work-orders', 'inventory', 'e-invoicing'],
    recommended: false,
  },
  {
    id: 'startup',
    name: 'Startup',
    price: { kind: 'monthly', amount: 349_900 },
    users: 8,
    invoicesPerMonth: 1_000,
    modules: ALL_MODULES,
    recommended: true,
  },
  {
    id: 'empresa',
    name: 'Empresa',
    price: { kind: 'monthly', amount: 649_900 },
    users: 20,
    invoicesPerMonth: 2_000,
    modules: ALL_MODULES,
    recommended: false,
  },
  {
    id: 'personalizado',
    name: 'Personalizado',
    price: { kind: 'custom' },
    users: null,
    invoicesPerMonth: null,
    modules: ALL_MODULES,
    recommended: false,
  },
];

export const highbosOverageNote =
  'Si llegas al tope de facturas o usuarios, no te bloqueamos: sigues trabajando y te avisamos para ajustar el plan.';

export const highpos: { name: 'HighPOS'; price: Price } = {
  name: 'HighPOS',
  price: { kind: 'per-unit-monthly', amount: 119_900, unit: 'caja' },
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
