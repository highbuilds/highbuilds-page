// Cards and comparison tables for the plans of /highbos and /highpos, built
// from src/data/pricing.ts so a price or a limit changes in one place.
import { cta } from './site';
import {
  highbosModules,
  highbosPlans,
  highposPlans,
  highbosPlansWithPos,
  highposExtraRegister,
  type HighbosPlan,
} from './pricing';
import { formatCOP, formatPrice } from '../lib/format';

/** true = included, false = not included, string = what it shows. */
export type Cell = boolean | string;

export interface PlanRow {
  label: string;
  hint?: string;
  cells: Cell[];
}

export interface PlanGroup {
  title: string;
  rows: PlanRow[];
}

export interface PlanCard {
  name: string;
  price: string;
  recommended: boolean;
  audience: string;
  facts: [string, string][];
  cta: { label: string; href: string };
}

const TAILORED = 'A medida';
const count = (n: number | null) => (n === null ? TAILORED : formatCOP(n).slice(1));
const all = (n: number, v: Cell): Cell[] => Array.from({ length: n }, () => v);

/* ---------------- HighBOS ---------------- */

const bosAction = (p: HighbosPlan) => (p.id === 'personalizado' ? cta.call : cta.demo);

export const highbosCards: PlanCard[] = highbosPlans.map((p) => ({
  name: p.name,
  price: formatPrice(p.price),
  recommended: p.recommended,
  audience: p.audience,
  facts: [
    ['Usuarios', count(p.users)],
    ['Facturas al mes', count(p.invoicesPerMonth)],
    ['Módulos', p.id === 'personalizado' ? 'Todos' : String(p.modules.length)],
  ],
  cta: bosAction(p),
}));

const bosN = highbosPlans.length;
const posAddOn = 'Se suma aparte';

export const highbosGroups: PlanGroup[] = [
  {
    title: 'Tamaño',
    rows: [
      { label: 'Usuarios', cells: highbosPlans.map((p) => count(p.users)) },
      { label: 'Sedes', cells: highbosPlans.map((p) => count(p.locations)) },
      {
        label: 'Empresas en la misma cuenta',
        hint: 'Varias razones sociales con una sola suscripción',
        cells: highbosPlans.map((p) => count(p.companies)),
      },
      {
        label: 'Facturas electrónicas al mes',
        hint: 'Si llegas al tope, no te bloqueamos',
        cells: highbosPlans.map((p) => count(p.invoicesPerMonth)),
      },
    ],
  },
  {
    title: 'Módulos',
    rows: highbosModules.map((m) => ({
      label: m.name,
      cells: highbosPlans.map((p) =>
        p.modules.includes(m.id) ? true : m.id === 'pos' ? posAddOn : false,
      ),
    })),
  },
  {
    title: 'En todos los planes',
    rows: [
      {
        label: 'Plantilla para tu sector',
        hint: 'Campos, estados y documentos de tu tipo de negocio',
        cells: all(bosN, true),
      },
      { label: 'Página web incluida', hint: 'En un subdominio de HighBuilds', cells: all(bosN, true) },
      { label: 'Tus datos, descargables cuando quieras', cells: all(bosN, true) },
      { label: 'Sin permanencia', cells: all(bosN, true) },
    ],
  },
  {
    title: 'Acompañamiento',
    rows: [
      { label: 'Soporte', cells: highbosPlans.map((p) => p.support) },
      {
        label: 'Sesión de arranque e importación de datos',
        cells: highbosPlans.map((p) => ['startup', 'empresa', 'personalizado'].includes(p.id)),
      },
      {
        label: 'Acompañamiento en la puesta en marcha',
        cells: highbosPlans.map((p) => ['empresa', 'personalizado'].includes(p.id)),
      },
      {
        label: 'Gerente de cuenta y acuerdo de servicio',
        cells: highbosPlans.map((p) => p.id === 'personalizado'),
      },
    ],
  },
];

/* ---------------- HighPOS ---------------- */

const withPos = highbosPlansWithPos.map((p) => p.name).join(' o ');
const extraRegister = formatPrice(highposExtraRegister).replace(' por caja', '');

export const highposCards: PlanCard[] = highposPlans.map((p) => ({
  name: p.name,
  price: formatPrice(p.price),
  recommended: p.recommended,
  audience: p.audience,
  facts: [
    ['Sedes', count(p.locations)],
    ['Mesas y zonas', p.id === 'mostrador' ? 'No' : 'Sí'],
    ['Cajas incluidas', p.id === 'sedes' ? TAILORED : '1'],
    ['Caja adicional', p.id === 'sedes' ? TAILORED : extraRegister],
  ],
  cta: p.id === 'sedes' ? cta.call : cta.demo,
}));

const posN = highposPlans.length;
const fromRestaurant: Cell[] = highposPlans.map((p) => p.id !== 'mostrador');
const onlySedes: Cell[] = highposPlans.map((p) => p.id === 'sedes');

export const highposGroups: PlanGroup[] = [
  {
    title: 'Vender',
    rows: [
      {
        label: 'Venta en mostrador',
        hint: 'Con opciones por producto: tipo de leche, adiciones, término',
        cells: all(posN, true),
      },
      { label: 'Para comer aquí o para llevar', cells: all(posN, true) },
      {
        label: 'Cobro en efectivo, transferencia o tarjeta',
        hint: 'También pagos divididos entre varios medios',
        cells: all(posN, true),
      },
      { label: 'Ventas en espera', cells: all(posN, true) },
      { label: 'Devoluciones y anulaciones', cells: all(posN, true) },
      {
        label: 'Venta sin internet',
        hint: 'Se sincroniza sola cuando vuelve la conexión',
        cells: all(posN, true),
      },
    ],
  },
  {
    title: 'Caja y turnos',
    rows: [
      { label: 'Cajeros con PIN', hint: 'Sabes quién vendió qué', cells: all(posN, true) },
      { label: 'Apertura y cierre de turno', hint: 'Con entradas y salidas de efectivo', cells: all(posN, true) },
      { label: 'Impresora térmica y cajón monedero', cells: all(posN, true) },
      { label: 'Tiquete digital con enlace', cells: all(posN, true) },
      { label: 'Datáfono integrado', cells: all(posN, 'Pronto') },
    ],
  },
  {
    title: 'Cocina y salón',
    rows: [
      {
        label: 'Pantalla de cocina',
        hint: 'Los pedidos llegan a cocina en cuanto se cobran',
        cells: all(posN, true),
      },
      { label: 'Comandas por estación', hint: 'Cocina, bar, postres', cells: all(posN, true) },
      { label: 'Mesas y zonas', hint: 'Salón, terraza, barra', cells: fromRestaurant },
      { label: 'Cuentas por mesa y división de cuenta', cells: fromRestaurant },
      { label: 'Propina sugerida y su reparto', cells: fromRestaurant },
    ],
  },
  {
    title: 'Facturación y fidelización',
    rows: [
      {
        label: 'Documento equivalente electrónico DIAN',
        hint: 'A través de un proveedor tercerizado',
        cells: all(posN, true),
      },
      { label: 'App de fidelización', cells: all(posN, true) },
      {
        label: 'Inventario y recetas',
        hint: 'Descuenta insumos y te muestra el costo por porción',
        cells: all(posN, 'Con HighBOS'),
      },
    ],
  },
  {
    title: 'Sedes y acompañamiento',
    rows: [
      { label: 'Sedes', cells: highposPlans.map((p) => count(p.locations)) },
      { label: 'Cajas incluidas por local', cells: highposPlans.map((p) => (p.id === 'sedes' ? TAILORED : '1')) },
      {
        label: 'Caja adicional',
        hint: 'Otra tablet de venta en el mismo local',
        cells: highposPlans.map((p) => (p.id === 'sedes' ? TAILORED : extraRegister)),
      },
      { label: 'Reportes por sede', cells: onlySedes },
      { label: 'Soporte', cells: highposPlans.map((p) => p.support) },
    ],
  },
];

export const highposNotes = [
  `Si ya tienes HighBOS ${withPos}, HighPOS viene incluido. En los demás planes de HighBOS lo sumas aparte.`,
  `Pagas por mes por cada local, con la primera caja incluida; cada caja adicional cuesta ${extraRegister}. Sin permanencia.`,
];
