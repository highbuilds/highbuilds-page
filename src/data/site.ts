// Site-wide links and calls to action.

export interface Link {
  label: string;
  href: string;
}

/** A page in one of the nav's menus: label and one line under it. */
export interface MenuLink extends Link {
  hint: string;
}

/** The "Nosotros" menu in the nav (in this order): one page each. */
export const aboutPages: MenuLink[] = [
  { label: 'Equipo', href: '/equipo', hint: 'Las personas detrás de HighBuilds' },
  { label: 'Proyectos', href: '/proyectos', hint: 'Lo que hemos construido por cuenta propia' },
  { label: 'Blog', href: '/blog', hint: 'Ideas sobre software, IA y automatización' },
];

/** The "Otros" menu in the nav: the sections of /otros. */
export const otherPages: MenuLink[] = [
  { label: 'Noticias', href: '/noticias', hint: 'Lo nuevo de HighBuilds: productos, proyectos y más' },
  { label: 'HighBuilds Jugo', href: '/otros#jugo', hint: 'El programa para que tu emprendimiento sea empresa' },
  { label: 'HighSkul', href: '/otros#highskul', hint: 'Nuestro lugar de cursos, próximamente' },
  { label: 'Alianzas', href: '/otros#alianzas', hint: 'Descuentos de la mano de nuestros aliados' },
];

export const navLinks: Link[] = [
  { label: 'Inicio', href: '/' },
  { label: 'HighBOS', href: '/highbos' },
  { label: 'HighPOS', href: '/highpos' },
  { label: 'Servicios', href: '/servicios' },
  { label: 'Nosotros', href: '/nosotros' },
  { label: 'Otros', href: '/otros' },
];

/** Company contact data (from highbuilds.com). */
export const contact = {
  legalName: 'HIGHBUILDS S.A.S',
  nit: '902.134.847',
  whatsapp: 'https://wa.me/573508475497',
  email: 'ventas@highbuilds.com',
  city: 'Bogotá, Colombia',
  hours: 'Lun – Sáb · 24h',
  availability: 'Disponibles 2026',
  social: [
    { label: 'Instagram', href: 'https://www.instagram.com/highbuilds.co/' },
    { label: 'TikTok', href: 'https://www.tiktok.com/@highbuilds.co' },
    { label: 'Facebook', href: 'https://www.facebook.com/profile.php?id=61595006721189' },
    { label: 'LinkedIn', href: 'https://www.linkedin.com/company/highbuilds' },
  ],
} as const;

export const legalLinks: Link[] = [
  { label: 'Términos', href: '/terminos' },
  { label: 'Datos personales', href: '/datos-personales' },
];

/**
 * `intent` in the URL lets the closing form preselect "qué necesitas".
 * Valid values: 'demo' | 'llamada'.
 */
export type ContactIntent = 'demo' | 'llamada';

export const cta = {
  /** Product chooser; the home page animates into it (hero/enter-login.ts). */
  login: { label: 'Ingresar', href: '/login' },
  team: { label: 'Hablar con el equipo', href: '/#contacto' },
  demo: { label: 'Solicitar demo →', href: '/?intent=demo#contacto' },
  call: { label: 'Agenda una llamada', href: '/?intent=llamada#contacto' },
} as const satisfies Record<string, Link>;
