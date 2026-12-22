// Everything HighBuilds has built that is public, for /proyectos: the two
// products, the studio's own projects (the same ones dev.highbuilds.com
// lists, with its one-line descriptions) and the clients (data/clients.ts).
// Covers are under /public/media/proyectos-hb, 720x576.

export interface Product {
  name: string;
  line: string;
  href: string;
}

export interface OwnProject {
  name: string;
  line: string;
  href: string;
  cover: string;
}

export const products: Product[] = [
  { name: 'HighBOS', line: 'El sistema de gestión para pymes: clientes, cotizaciones, inventario, facturación y finanzas en un solo lugar.', href: '/highbos' },
  { name: 'HighPOS', line: 'El punto de venta: ventas, caja e inventario para el mostrador.', href: '/highpos' },
];

const own = (slug: string, name: string, line: string): OwnProject => ({
  name,
  line,
  href: `https://dev.highbuilds.com/${slug}/`,
  cover: `/media/proyectos-hb/${slug}.webp`,
});

export const ownProjects: OwnProject[] = [
  own('highgo', 'HighGo', 'Domicilios de la tienda del barrio'),
  own('cuadre', 'Cuadre', 'Canchas y partidos abiertos'),
  own('brote', 'Brote', 'Terapia con psicólogos recién graduados'),
  own('cads', 'CaDS', 'Cuidado, vacunas y adopción de mascotas'),
  own('segunda-mano', 'Segunda Mano', 'Compra y venta de ropa usada'),
  own('turnos', 'Turnos', 'Agenda para barberías y salones'),
  own('natillera', 'Natillera', 'Las cuentas de la natillera'),
  own('cotiza', 'Cotiza', 'Cotizaciones dictadas para oficios'),
  own('mercar', 'Mercar', 'Comparador de precios del mercado'),
  own('tycoon', 'Tycoon de pareja', 'Juego cooperativo para dos'),
  own('microestudio', 'Microestudio', 'Juego idle de escritorio'),
  own('rastro', 'Rastro', 'A dónde se fue el uso de Claude Code'),
  own('donde-queda', '¿Dónde queda?', 'Reto diario de geografía de Colombia'),
  own('isocaja', 'isocaja', 'Pixel art isométrico con código'),
];
