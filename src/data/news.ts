// Noticias (/noticias, and the latest one on /otros): everything new at
// HighBuilds, one flat list. To publish: add an entry here; `sortedNews`
// orders them newest first. Only
// what is already public goes here, with the date it went out.

export type NewsKind = 'Producto' | 'Proyecto' | 'Servicios' | 'Equipo' | 'Empresa' | 'Alianzas' | 'Blog';

export interface NewsItem {
  /** ISO date (YYYY-MM-DD). */
  date: string;
  kind: NewsKind;
  title: string;
  text: string;
  link?: { label: string; href: string };
}

export const news: NewsItem[] = [
  {
    date: '2026-12-22',
    kind: 'Producto',
    title: 'Ahora armas tu propio plan de HighBOS y HighPOS',
    text: 'Partes de un precio base y sumas solo los módulos que necesitas. Puedes empezar con la plantilla de tu tipo de negocio y añadir extras de un solo pago.',
    link: { label: 'Armar mi plan', href: '/highbos/armar' },
  },
  {
    date: '2026-12-22',
    kind: 'Empresa',
    title: 'Presentamos HighBuilds Jugo',
    text: 'El programa para que un emprendimiento se convierta en empresa: te ayudamos a constituirte y te damos software, asesoría y networking.',
    link: { label: 'Conocer Jugo', href: '/otros#jugo' },
  },
  {
    date: '2026-12-22',
    kind: 'Empresa',
    title: 'HighSkul viene en camino',
    text: 'Será nuestro lugar de cursos: lo que aprendemos construyendo software, IA y automatización, enseñado paso a paso. Todavía no abre.',
    link: { label: 'Ver HighSkul', href: '/otros#highskul' },
  },
  {
    date: '2026-12-22',
    kind: 'Equipo',
    title: 'El equipo tiene su propia página',
    text: 'Conoce a las personas detrás de HighBuilds y escríbele a cada una: su IA te responde al instante con su trabajo y su experiencia.',
    link: { label: 'Conocer al equipo', href: '/equipo' },
  },
  {
    date: '2026-12-22',
    kind: 'Proyecto',
    title: 'Nuestros proyectos propios, en un solo lugar',
    text: 'Reunimos lo que hemos construido por cuenta propia: HighGo, Cuadre, Brote, Turnos, Natillera, Cotiza, Mercar y más, cada uno con su enlace.',
    link: { label: 'Ver proyectos', href: '/proyectos' },
  },
  {
    date: '2026-12-22',
    kind: 'Proyecto',
    title: 'Trufa ahora se llama CaDS',
    text: 'Nuestra app de cuidado, vacunas y adopción de mascotas cambia de nombre y estrena portada.',
    link: { label: 'Abrir CaDS', href: 'https://dev.highbuilds.com/cads/' },
  },
  {
    date: '2026-12-20',
    kind: 'Servicios',
    title: 'Cada servicio tiene su página',
    text: 'Asesoría, software a medida, páginas web, marketing, agentes de IA y automatizaciones: qué incluye cada uno y cómo pedirlo.',
    link: { label: 'Ver servicios', href: '/servicios' },
  },
  {
    date: '2026-12-20',
    kind: 'Alianzas',
    title: 'Descuentos de la mano de nuestros aliados',
    text: 'Precio especial para la comunidad de la Universidad Católica de Colombia, para quienes trabajan en empresas que ya son clientes y para estudiantes de HighSkul.',
    link: { label: 'Ver alianzas', href: '/otros#alianzas' },
  },
  {
    date: '2026-12-20',
    kind: 'Empresa',
    title: 'Ya estamos en LinkedIn y en TikTok',
    text: 'Abrimos la página de la empresa en LinkedIn y nuestra cuenta de TikTok pasa a ser @highbuilds.co.',
    link: { label: 'Seguirnos en LinkedIn', href: 'https://www.linkedin.com/company/highbuilds' },
  },
  {
    date: '2026-10-29',
    kind: 'Blog',
    title: 'Dots, Muse o Grok Bot: ¿qué agente de IA le sirve a tu negocio?',
    text: 'Comparamos los agentes de OpenAI, Meta y xAI: qué hacen, cuánto cuestan, si funcionan en Latinoamérica y qué alternativas le convienen más a una pyme.',
    link: { label: 'Leer el artículo', href: '/blog/agentes-ia-dots-muse-grok/' },
  },
  {
    date: '2026-10-24',
    kind: 'Blog',
    title: 'Qué puedes automatizar en tu negocio (y cómo hacerlo hoy)',
    text: 'Una prueba de tres preguntas para saber qué automatizar y cinco recetas paso a paso con herramientas que ya usas.',
    link: { label: 'Leer el artículo', href: '/blog/que-automatizar-en-tu-negocio/' },
  },
  {
    date: '2026-10-04',
    kind: 'Blog',
    title: '¿Software a medida o una suscripción más?',
    text: 'Cinco señales de que toca construir tu propio sistema, el costo total a tres años y qué exigir en el contrato.',
    link: { label: 'Leer el artículo', href: '/blog/software-a-medida-o-suscripcion/' },
  },
  {
    date: '2026-10-03',
    kind: 'Blog',
    title: 'Cómo conectar un chatbot a la información de tu empresa sin que invente',
    text: 'Por qué los chatbots con IA inventan, qué es RAG y cómo preparar tus documentos para que el asistente responda con datos reales.',
    link: { label: 'Leer el artículo', href: '/blog/chatbot-con-datos-de-tu-empresa/' },
  },
];

/** Newest first. Stable: entries of the same day keep the order above. */
export const sortedNews: NewsItem[] = [...news].sort((a, b) => b.date.localeCompare(a.date));

const MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
/** '2026-12-22' -> '22 dic 2026'. */
export function newsDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  return `${d} ${MONTHS[m - 1]} ${y}`;
}
