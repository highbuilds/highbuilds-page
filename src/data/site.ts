// Site-wide links and calls to action.

export interface Link {
  label: string;
  href: string;
}

export const navLinks: Link[] = [
  { label: 'Inicio', href: '/' },
  { label: 'HighBOS', href: '/highbos' },
  { label: 'HighPOS', href: '/highpos' },
  { label: 'Servicios', href: '/servicios' },
  { label: 'Nosotros', href: '/nosotros' },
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
  /** Clients' platform (address still to be given: '#' until then). */
  login: { label: 'Ingresar', href: '#' },
  team: { label: 'Hablar con el equipo', href: '/#contacto' },
  demo: { label: 'Solicitar demo →', href: '/?intent=demo#contacto' },
  call: { label: 'Agenda una llamada', href: '/?intent=llamada#contacto' },
} as const satisfies Record<string, Link>;
