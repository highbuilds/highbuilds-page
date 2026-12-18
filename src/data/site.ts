// Site-wide links and calls to action.

export interface Link {
  label: string;
  href: string;
}

export const navLinks: Link[] = [
  { label: 'Inicio', href: '/' },
  { label: 'HighBOS', href: '/highbos' },
  { label: 'HighPOS', href: '/highpos' },
  { label: 'Asesoría', href: '/asesoria' },
  { label: 'Servicios', href: '/servicios' },
  { label: 'Nosotros', href: '/nosotros' },
];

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
  team: { label: 'Hablar con el equipo', href: '/#contacto' },
  demo: { label: 'Solicitar demo →', href: '/?intent=demo#contacto' },
  call: { label: 'Agenda una llamada', href: '/?intent=llamada#contacto' },
} as const satisfies Record<string, Link>;
