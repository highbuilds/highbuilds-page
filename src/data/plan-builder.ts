// "Arma tu plan" (/highbos/armar and /highpos/armar): a base price, modules
// added one by one, sizes, a template per business type and one-time extras.
//
// PROVISIONAL: every amount here was derived from the former fixed plans
// (src/data/pricing.ts) to build the page, and none has been confirmed by
// Kevin. Replace them before this is published.
import { highbosModules, type HighbosModuleId } from './pricing';
import { businesses } from './businesses';

export type BuilderProduct = 'highbos' | 'highpos';

export interface BuilderModule {
  id: string;
  name: string;
  summary: string;
  /** Per month. 0 with `included` = part of the base. */
  price: number;
  included: boolean;
}

/** Something counted: users, sites, registers. */
export interface BuilderCounter {
  id: string;
  name: string;
  hint: string;
  /** How many the base brings. */
  included: number;
  max: number;
  /** Per month, for each one beyond the included. */
  price: number;
  unit: string;
}

/** One choice out of several (invoices per month). */
export interface BuilderTier {
  id: string;
  name: string;
  hint: string;
  options: { label: string; price: number }[];
}

export interface BuilderTemplate {
  name: string;
  group: string;
  modules: string[];
}

export interface BuilderExtra {
  id: string;
  name: string;
  summary: string;
  /** One-time. */
  price: number;
}

export interface Builder {
  product: BuilderProduct;
  name: string;
  /** Per month. */
  base: number;
  /** What the base price is for, after the amount ("/ mes" or "por local / mes"). */
  baseUnit: string;
  baseIncludes: string[];
  modules: BuilderModule[];
  counters: BuilderCounter[];
  tiers: BuilderTier[];
  templates: BuilderTemplate[];
  extras: BuilderExtra[];
}

/* ---------------- HighBOS ---------------- */

const BOS_INCLUDED: HighbosModuleId[] = ['quotes', 'e-invoicing'];
const BOS_PRICE: Record<HighbosModuleId, number> = {
  quotes: 0,
  'e-invoicing': 0,
  crm: 49_900,
  'work-orders': 49_900,
  inventory: 59_900,
  finance: 59_900,
  team: 39_900,
  pos: 119_900,
  integrations: 39_900,
  assistant: 59_900,
};

export const highbosBuilder: Builder = {
  product: 'highbos',
  name: 'HighBOS',
  base: 89_900,
  baseUnit: '/ mes',
  baseIncludes: [
    'Cotizaciones',
    'Facturación electrónica DIAN',
    '3 usuarios, 1 sede y 100 facturas al mes',
    'Plantilla para tu sector',
    'Página web en un subdominio de HighBuilds',
  ],
  modules: highbosModules.map((m) => ({
    id: m.id,
    name: m.name,
    summary: m.summary,
    price: BOS_PRICE[m.id],
    included: BOS_INCLUDED.includes(m.id),
  })),
  counters: [
    {
      id: 'users',
      name: 'Usuarios',
      hint: 'Cada persona entra con su propia cuenta.',
      included: 3,
      max: 50,
      price: 14_900,
      unit: 'usuario',
    },
    {
      id: 'locations',
      name: 'Sedes',
      hint: 'Locales o bodegas con su propio inventario y caja.',
      included: 1,
      max: 20,
      price: 59_900,
      unit: 'sede',
    },
  ],
  tiers: [
    {
      id: 'invoices',
      name: 'Facturas electrónicas al mes',
      hint: 'Si llegas al tope no te bloqueamos: te avisamos para ajustar.',
      options: [
        { label: '100', price: 0 },
        { label: '300', price: 19_900 },
        { label: '1.000', price: 49_900 },
        { label: '2.000', price: 89_900 },
      ],
    },
  ],
  templates: businesses.map((b) => ({
    name: b.name,
    group: b.group,
    modules: b.pos ? [...b.modules, 'pos'] : b.modules,
  })),
  extras: [
    {
      id: 'import',
      name: 'Importación de tus datos',
      summary: 'Pasamos tus clientes, productos y saldos desde Excel o tu sistema anterior.',
      price: 290_000,
    },
    {
      id: 'training',
      name: 'Capacitación para tu equipo',
      summary: 'Una sesión en vivo de dos horas con tu equipo, sobre tu propia cuenta.',
      price: 190_000,
    },
    {
      id: 'launch',
      name: 'Puesta en marcha acompañada',
      summary: 'Configuramos contigo campos, estados y documentos, y te acompañamos el primer mes.',
      price: 490_000,
    },
  ],
};

/* ---------------- HighPOS ---------------- */

const posTemplate = (name: string, modules: string[]): BuilderTemplate => ({
  name,
  group: 'Tipo de local',
  modules,
});

export const highposBuilder: Builder = {
  product: 'highpos',
  name: 'HighPOS',
  base: 119_900,
  baseUnit: 'por local / mes',
  baseIncludes: [
    'Venta en mostrador, para comer aquí o para llevar',
    'Caja, turnos y cajeros con PIN',
    'Pantalla de cocina y comandas por estación',
    'Venta sin internet',
    'Documento equivalente electrónico DIAN',
    '1 caja por local',
  ],
  modules: [
    {
      id: 'counter',
      name: 'Venta en mostrador',
      summary: 'Cobro en efectivo, transferencia o tarjeta, ventas en espera y devoluciones.',
      price: 0,
      included: true,
    },
    {
      id: 'kitchen',
      name: 'Pantalla de cocina',
      summary: 'Los pedidos llegan a cocina en cuanto se cobran, por estación.',
      price: 0,
      included: true,
    },
    {
      id: 'tables',
      name: 'Mesas y salón',
      summary: 'Mesas y zonas, cuentas por mesa, división de cuenta y propina sugerida.',
      price: 50_000,
      included: false,
    },
    {
      id: 'loyalty',
      name: 'App de fidelización',
      summary: 'Tus clientes acumulan y redimen desde su celular.',
      price: 0,
      included: true,
    },
    {
      id: 'inventory',
      name: 'Inventario y recetas',
      summary: 'Descuenta insumos con cada venta y te muestra el costo por porción.',
      price: 59_900,
      included: false,
    },
    {
      id: 'site-reports',
      name: 'Reportes por sede',
      summary: 'Ventas, turnos y productos de cada local, comparados en una sola vista.',
      price: 39_900,
      included: false,
    },
  ],
  counters: [
    {
      id: 'locations',
      name: 'Locales',
      hint: 'Cada local se cobra con su primera caja incluida.',
      included: 1,
      max: 20,
      price: 119_900,
      unit: 'local',
    },
    {
      id: 'registers',
      name: 'Cajas adicionales',
      hint: 'Otra tablet de venta en el mismo local.',
      included: 0,
      max: 20,
      price: 39_900,
      unit: 'caja',
    },
  ],
  tiers: [],
  templates: [
    posTemplate('Cafetería o panadería', []),
    posTemplate('Comidas rápidas o food truck', []),
    posTemplate('Restaurante', ['tables', 'inventory']),
    posTemplate('Bar o discoteca', ['tables', 'inventory']),
    posTemplate('Tienda o minimercado', ['inventory']),
  ],
  extras: [
    {
      id: 'menu',
      name: 'Carga de tu carta',
      summary: 'Subimos tus productos, precios, opciones y adiciones por ti.',
      price: 190_000,
    },
    {
      id: 'hardware',
      name: 'Instalación de impresora y cajón',
      summary: 'Dejamos conectados la impresora térmica y el cajón monedero de tu local.',
      price: 150_000,
    },
    {
      id: 'training',
      name: 'Capacitación para tu equipo',
      summary: 'Una sesión en vivo de dos horas con cajeros y meseros, sobre tu propia cuenta.',
      price: 190_000,
    },
  ],
};
