// One page per service under /servicios/<slug>, and the "Servicios" menu in
// the nav (in this order). Copy taken from the services the studio already
// describes (data/services.ts); no figures that are not ours.

export interface ServicePage {
  slug: string;
  /** Menu label. */
  label: string;
  /** One line under the label in the menu. */
  hint: string;
  title: string;
  lede: string;
  includes: string[];
  /** What the visitor asks for on WhatsApp. */
  ask: string;
}

export const servicePages: ServicePage[] = [
  {
    slug: 'asesoria',
    label: 'Asesoría',
    hint: 'Ordena la decisión antes de comprar tecnología',
    title: 'Asesoría tecnológica',
    lede: 'Antes de comprar tecnología, ordenamos la decisión contigo: un diagnóstico con plan concreto, consultoría por horas para algo puntual o acompañamiento mensual como tu área de tecnología.',
    includes: [
      'Diagnóstico con un plan concreto',
      'Consultoría por horas para algo puntual',
      'Acompañamiento mensual como tu área de tecnología',
    ],
    ask: 'Asesoría tecnológica',
  },
  {
    slug: 'software',
    label: 'Software',
    hint: 'CRMs, paneles y sistemas a medida',
    title: 'Software a medida',
    lede: 'Cuando la herramienta que necesitas no existe, la construimos: CRMs, paneles y sistemas hechos alrededor de cómo trabaja tu negocio, no al revés.',
    includes: [
      'CRMs, paneles y sistemas a medida',
      'Diseñado a partir de cómo trabaja tu equipo',
      'Integración con las herramientas que ya usas',
      'Acompañamiento después de la entrega',
    ],
    ask: 'Software a medida',
  },
  {
    slug: 'paginas-web',
    label: 'Páginas web',
    hint: 'Sitios y tiendas en línea a la medida',
    title: 'Páginas web y e-commerce',
    lede: 'Sitios rápidos, hechos a la medida de tu marca y pensados para convertir. Tiendas en línea con pasarela de pago, inventario y panel propio. Diseños únicos e inmersivos que destacan en la era de las páginas simples hechas con IA.',
    includes: [
      'Sitio a la medida de tu marca',
      'Tienda en línea con pasarela de pago e inventario',
      'Panel propio para administrarla',
      'Diseño pensado para convertir visitas en clientes',
    ],
    ask: 'Páginas web y e-commerce',
  },
  {
    slug: 'marketing',
    label: 'Marketing',
    hint: 'Anuncios y avatares hechos con IA',
    title: 'Marketing con IA',
    lede: 'Creativos para Meta, TikTok y Google producidos con IA. Avatares y voceros digitales que presentan tu producto sin grabar un solo video (UGC IA). Analizamos lo que funciona para escalarlo y repetirlo.',
    includes: [
      'Creativos para Meta, TikTok y Google',
      'Avatares y voceros digitales (UGC IA)',
      'Análisis de lo que funciona para repetirlo',
    ],
    ask: 'Marketing con IA',
  },
  {
    slug: 'agentes-ia',
    label: 'Agentes IA',
    hint: 'Chatbots y agentes de voz 24/7',
    title: 'Agentes IA',
    lede: 'Asistentes que responden, califican y agendan por WhatsApp, web o teléfono. Disponibles 24/7 y con el tono de tu negocio. Transformamos leads en clientes y retomamos aquellos que llevan tiempo guardados.',
    includes: [
      'Atención por WhatsApp, web o teléfono',
      'Responden, califican y agendan 24/7',
      'Seguimiento a los contactos que se quedaron sin respuesta',
    ],
    ask: 'Agentes IA',
  },
  {
    slug: 'automatizaciones',
    label: 'Automatizaciones',
    hint: 'Conecta tus herramientas y quita lo repetitivo',
    title: 'Automatizaciones',
    lede: 'Conectamos tus herramientas y eliminamos tareas repetitivas, para que tu equipo dedique su tiempo a lo que sí necesita una persona.',
    includes: [
      'Conexión entre las herramientas que ya usas',
      'Fin de las tareas repetitivas',
    ],
    ask: 'Automatizaciones',
  },
];
