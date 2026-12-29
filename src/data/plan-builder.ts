// "Arma tu plan" (/highbos/armar and /highpos/armar): a base price, modules
// added one by one, sizes, a template per business type and one-time extras.
//
// HighBOS: every amount comes from `highbosPricing` (src/data/pricing.ts);
// none is written here. HighPOS: still PROVISIONAL, derived from the former
// fixed plans and not confirmed by Kevin; replace before it is published.
import { highbosModules, highbosModuleNote, highbosPricing } from './pricing';
import { formatCount } from '../lib/format';

export type BuilderProduct = 'highbos' | 'highpos';

export interface BuilderModule {
  id: string;
  name: string;
  summary: string;
  /** Per month. 0 with `included` = part of the base. */
  price: number;
  included: boolean;
  /** Ids of the modules this one needs: marked with it, and unmarking one unmarks it. */
  requires?: string[];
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
  /** Id of the module this choice belongs to: locked on its first option without it. */
  needs?: string;
  options: { label: string; price: number }[];
}

export interface BuilderTemplate {
  /** Selects it from the URL: /<product>/armar/?desde=<id>. */
  id?: string;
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

/** The words of the page that change with the product. */
export interface BuilderCopy {
  title: string;
  steps: string[];
  template: { title: string; lede: string; label: string; none: string };
  summaryTitle: string;
  barLink: string;
  cta: string;
  /** Under the button: what happens after asking for it. */
  small: string;
  /** First line of the WhatsApp message. */
  message: string;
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
  copy: BuilderCopy;
}

/* ---------------- HighBOS ---------------- */

const { base, documents } = highbosPricing;
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export const highbosBuilder: Builder = {
  product: 'highbos',
  name: 'HighBOS',
  base: base.amount,
  baseUnit: '/ mes',
  baseIncludes: [plural(base.users, 'usuario', 'usuarios'), plural(base.locations, 'sede', 'sedes')],
  modules: highbosModules.map((m) => ({
    id: m.id,
    name: m.name,
    summary: [m.summary, highbosModuleNote(m.id)].filter(Boolean).join(' '),
    price: highbosPricing.modules[m.id],
    included: false,
    requires: highbosPricing.requires[m.id],
  })),
  counters: [
    {
      id: 'users',
      name: 'Usuarios',
      hint: 'Cada persona entra con su propia cuenta.',
      included: base.users,
      max: 50,
      price: highbosPricing.extraUser,
      unit: 'usuario',
    },
    {
      id: 'locations',
      name: 'Sedes',
      hint: 'Locales o bodegas con su propio inventario y caja.',
      included: base.locations,
      max: 20,
      price: highbosPricing.extraLocation,
      unit: 'sede',
    },
  ],
  tiers: [
    {
      id: 'documents',
      name: 'Documentos electrónicos al mes',
      hint: `Van con el módulo de facturación electrónica. Si pasas el cupo no se bloquea: te avisamos al ${documents.warnAtPercent} % y te ofrecemos una bolsa mayor.`,
      needs: documents.module,
      options: [
        { label: formatCount(documents.included), price: 0 },
        ...documents.bags.map((bag) => ({ label: formatCount(bag.documents), price: bag.amount })),
      ],
    },
  ],
  templates: highbosPricing.startingPoints.map((p) => ({
    id: p.id,
    name: p.name,
    group: 'Puntos de partida',
    modules: p.modules,
  })),
  extras: [],
  copy: {
    title: 'Arma tu HighBOS',
    steps: ['Elige tus módulos', 'Lo confirmamos contigo', 'Entras a tu HighBOS'],
    template: {
      title: 'Empieza con un punto de partida',
      lede: 'No son planes: marcan unos módulos y después quitas o agregas los que quieras.',
      label: 'Punto de partida',
      none: 'Ninguno, lo armo yo',
    },
    summaryTitle: 'Tu mensualidad',
    barLink: 'Ver el detalle',
    cta: 'Solicitar estos módulos',
    small:
      'Nos llega tu selección por WhatsApp y la confirmamos contigo. Ves el total antes de confirmar, y después puedes agregar o quitar módulos.',
    message: 'Hola, quiero HighBOS con esto:',
  },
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
  copy: {
    title: 'Arma tu plan de HighPOS',
    steps: ['Arma tu plan', 'Paga', 'Personaliza y entra'],
    template: {
      title: 'Empieza con una plantilla',
      lede: 'Elige tu tipo de negocio y marcamos los módulos que solemos proponer. Después los ajustas.',
      label: 'Tipo de negocio',
      none: 'Sin plantilla, lo armo yo',
    },
    summaryTitle: 'Tu plan',
    barLink: 'Ver mi plan',
    cta: 'Solicitar este plan',
    small:
      'El pago en línea estará disponible pronto. Por ahora nos llega tu plan por WhatsApp, lo confirmamos contigo y activamos tu cuenta.',
    message: 'Hola, quiero este plan de HighPOS:',
  },
};
