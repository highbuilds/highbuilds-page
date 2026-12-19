// Business types for /buscador: the HighBOS modules we propose for each one.
// Proposals, not limits: modules can be adjusted to each business.
import { highbosPlans, type HighbosModuleId, type HighbosPlan } from './pricing';

export type BusinessGroup = 'Servicios' | 'Comercio y ventas' | 'Restaurantes y comida';

export interface Business {
  name: string;
  group: BusinessGroup;
  /** Extra words people may search with. */
  keywords: string[];
  modules: HighbosModuleId[];
  /** Sells at a counter: HighPOS (in HighBOS Empresa, or per register) is part of the proposal. */
  pos?: boolean;
}

export const businessGroups: BusinessGroup[] = ['Servicios', 'Comercio y ventas', 'Restaurantes y comida'];

export const businesses: Business[] = [
  // Servicios
  { name: 'Servicio técnico y reparaciones', group: 'Servicios', keywords: ['celulares', 'computadores', 'electrodomésticos', 'garantías'], modules: ['crm', 'quotes', 'work-orders', 'inventory', 'e-invoicing'] },
  { name: 'Talleres mecánicos', group: 'Servicios', keywords: ['carros', 'motos', 'autos', 'repuestos', 'mecánica'], modules: ['crm', 'quotes', 'work-orders', 'inventory', 'e-invoicing'] },
  { name: 'Mantenimiento e instalaciones', group: 'Servicios', keywords: ['aires', 'plomería', 'eléctricos', 'técnicos en campo'], modules: ['crm', 'quotes', 'work-orders', 'inventory', 'e-invoicing'] },
  { name: 'Construcción y remodelación', group: 'Servicios', keywords: ['obras', 'contratistas', 'acabados', 'arquitectura'], modules: ['crm', 'quotes', 'work-orders', 'inventory', 'e-invoicing', 'finance'] },
  { name: 'Agencias de marketing y diseño', group: 'Servicios', keywords: ['publicidad', 'creativos', 'proyectos', 'freelance'], modules: ['crm', 'quotes', 'work-orders', 'e-invoicing', 'finance'] },
  { name: 'Consultorías y asesorías', group: 'Servicios', keywords: ['contadores', 'abogados', 'profesionales', 'honorarios'], modules: ['crm', 'quotes', 'e-invoicing'] },
  { name: 'Transporte y logística', group: 'Servicios', keywords: ['envíos', 'mensajería', 'fletes', 'mudanzas'], modules: ['crm', 'quotes', 'work-orders', 'e-invoicing', 'finance'] },
  { name: 'Academias y cursos', group: 'Servicios', keywords: ['educación', 'clases', 'colegios', 'matrículas'], modules: ['crm', 'e-invoicing', 'finance'] },
  { name: 'Gimnasios y centros deportivos', group: 'Servicios', keywords: ['membresías', 'entrenamiento', 'fitness'], modules: ['crm', 'e-invoicing', 'finance'] },
  { name: 'Peluquerías, barberías y spas', group: 'Servicios', keywords: ['belleza', 'estética', 'uñas', 'citas'], modules: ['crm', 'inventory', 'e-invoicing'], pos: true },
  // Comercio y ventas
  { name: 'Tiendas de barrio y minimercados', group: 'Comercio y ventas', keywords: ['supermercado', 'abarrotes', 'víveres'], modules: ['inventory', 'e-invoicing'], pos: true },
  { name: 'Ferreterías', group: 'Comercio y ventas', keywords: ['materiales', 'herramientas', 'construcción'], modules: ['crm', 'quotes', 'inventory', 'e-invoicing', 'finance'], pos: true },
  { name: 'Distribuidoras y mayoristas', group: 'Comercio y ventas', keywords: ['bodega', 'pedidos', 'por mayor', 'proveedores'], modules: ['crm', 'quotes', 'inventory', 'e-invoicing', 'finance'] },
  { name: 'Ropa, calzado y accesorios', group: 'Comercio y ventas', keywords: ['moda', 'boutique', 'tallas'], modules: ['crm', 'inventory', 'e-invoicing'], pos: true },
  { name: 'Tiendas en línea', group: 'Comercio y ventas', keywords: ['e-commerce', 'ecommerce', 'ventas por redes', 'domicilios'], modules: ['crm', 'inventory', 'e-invoicing'] },
  { name: 'Papelerías y misceláneas', group: 'Comercio y ventas', keywords: ['útiles', 'variedades', 'regalos'], modules: ['inventory', 'e-invoicing'], pos: true },
  // Restaurantes y comida
  { name: 'Restaurantes', group: 'Restaurantes y comida', keywords: ['comida', 'cocina', 'mesas', 'domicilios'], modules: ['inventory', 'e-invoicing'], pos: true },
  { name: 'Cafeterías y panaderías', group: 'Restaurantes y comida', keywords: ['café', 'pan', 'pastelería', 'postres'], modules: ['inventory', 'e-invoicing'], pos: true },
  { name: 'Bares y discotecas', group: 'Restaurantes y comida', keywords: ['cócteles', 'licores', 'noche'], modules: ['inventory', 'e-invoicing'], pos: true },
  { name: 'Comidas rápidas y food trucks', group: 'Restaurantes y comida', keywords: ['hamburguesas', 'pizza', 'perros', 'rápida'], modules: ['inventory', 'e-invoicing'], pos: true },
  { name: 'Catering y eventos', group: 'Restaurantes y comida', keywords: ['banquetes', 'fiestas', 'bodas'], modules: ['crm', 'quotes', 'work-orders', 'inventory', 'e-invoicing'] },
];

/** The cheapest paid plan whose modules cover the proposal. */
export function minimumPlan(modules: HighbosModuleId[]): HighbosPlan {
  const paid = highbosPlans.filter((p) => p.price.kind !== 'custom');
  return (
    paid.find((p) => modules.every((m) => p.modules.includes(m))) ?? highbosPlans[highbosPlans.length - 1]
  );
}
