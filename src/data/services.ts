// The studio's services: one source for the home dock (Services.astro) and the
// /servicios page. `home: false` keeps a service off the home section only.

export interface Service {
  id: string;
  short: string;
  title: string;
  desc: string;
  /** What it covers, for the /servicios page. */
  includes: string[];
  home: boolean;
}

export const services: Service[] = [
  {
    id: 'svc-web',
    short: 'Web',
    title: 'Páginas web y e-commerce',
    desc: 'Sitios rápidos, hechos a la medida de tu marca y pensados para convertir. Tiendas en línea con pasarela de pago, inventario y panel propio. Diseños únicos e inmersivos que destacan en la era de las páginas simples hechas con IA.',
    includes: [
      'Sitio a la medida de tu marca',
      'Tienda en línea con pasarela de pago e inventario',
      'Panel propio para administrarla',
      'Diseño pensado para convertir visitas en clientes',
    ],
    home: true,
  },
  {
    id: 'svc-ads',
    short: 'Anuncios IA',
    title: 'Anuncios y avatares IA',
    desc: 'Creativos para Meta, TikTok y Google producidos con IA. Avatares y voceros digitales que presentan tu producto sin grabar un solo video (UGC IA). Analizamos lo que funciona para escalarlo y repetirlo.',
    includes: [
      'Creativos para Meta, TikTok y Google',
      'Avatares y voceros digitales (UGC IA)',
      'Análisis de lo que funciona para repetirlo',
    ],
    home: true,
  },
  {
    id: 'svc-bots',
    short: 'Chatbots IA',
    title: 'Chatbots y agentes de voz IA',
    desc: 'Asistentes que responden, califican y agendan por WhatsApp, web o teléfono. Disponibles 24/7 y con el tono de tu negocio. Transformamos leads en clientes y retomamos aquellos que llevan tiempo guardados.',
    includes: [
      'Atención por WhatsApp, web o teléfono',
      'Responden, califican y agendan 24/7',
      'Seguimiento a los contactos que se quedaron sin respuesta',
    ],
    home: true,
  },
  {
    id: 'svc-auto',
    short: 'Automatización',
    title: 'Automatizaciones y software',
    desc: 'Conectamos tus herramientas y eliminamos tareas repetitivas. Y cuando la herramienta no existe, la construimos: CRMs, paneles y sistemas a medida. ¡Cualquier idea podemos construirla!',
    includes: [
      'Conexión entre las herramientas que ya usas',
      'Fin de las tareas repetitivas',
      'CRMs, paneles y sistemas a medida',
    ],
    home: false,
  },
  {
    id: 'svc-advisory',
    short: 'Asesoría',
    title: 'Asesoría tecnológica',
    desc: 'Antes de comprar tecnología, ordenamos la decisión contigo: un diagnóstico con plan concreto, consultoría por horas para algo puntual o acompañamiento mensual como tu área de tecnología.',
    includes: [
      'Diagnóstico con un plan concreto',
      'Consultoría por horas para algo puntual',
      'Acompañamiento mensual como tu área de tecnología',
    ],
    home: true,
  },
];
