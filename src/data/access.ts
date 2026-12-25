// /login: where each HighBuilds product is entered.
import { contact } from './site';

export interface Access {
  name: string;
  text: string;
  /** Line icon: path on a 24 x 24 grid. */
  icon: string;
  /** Sign-in address. Without it the card shows as «Próximamente» and is not a link. */
  href?: string;
  /** Text of the link, when it is not «Entrar». */
  action?: string;
}

export const accesses: Access[] = [
  {
    name: 'HighBOS',
    text: 'Clientes, cotizaciones, inventario, facturación y finanzas.',
    icon: 'M4 4h7v9H4zM13 4h7v5h-7zM13 11h7v9h-7zM4 15h7v5H4z',
  },
  {
    name: 'HighPOS',
    text: 'La caja y la cocina de tu restaurante o cafetería.',
    icon: 'M5 3h14v18l-2.4-1.6L14.3 21 12 19.4 9.7 21l-2.3-1.6L5 21zM9 8h6M9 12h6',
  },
  {
    name: 'Fidelización',
    text: 'Las tarjetas y los premios de tus clientes frecuentes.',
    icon: 'M12 20s-7.5-4.6-7.5-10.2A4.2 4.2 0 0 1 12 7.2a4.2 4.2 0 0 1 7.5 2.6C19.5 15.4 12 20 12 20z',
  },
  {
    name: 'Otros',
    text: '¿Tu sistema lo hicimos a medida? Escríbenos y te damos tu acceso.',
    icon: 'M4 12a1 1 0 1 0 2 0a1 1 0 1 0-2 0M11 12a1 1 0 1 0 2 0a1 1 0 1 0-2 0M18 12a1 1 0 1 0 2 0a1 1 0 1 0-2 0',
    href: contact.whatsapp,
    action: 'Pedir acceso',
  },
];
