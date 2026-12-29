import { highbosPricing, type Price } from '../data/pricing';

/** 89900 -> "$89.900" (Colombian grouping with dots, no decimals). */
export function formatCOP(amount: number): string {
  const digits = Math.round(amount).toString();
  return `$${digits.replace(/\B(?=(\d{3})+(?!\d))/g, '.')}`;
}

/** Human label for any price on the site. */
export function formatPrice(p: Price): string {
  switch (p.kind) {
    case 'monthly':
      return `${formatCOP(p.amount)} / mes`;
    case 'per-unit-monthly':
      return `${formatCOP(p.amount)} por ${p.unit} / mes`;
    case 'one-time':
      return `${formatCOP(p.amount)} pago único`;
    case 'hourly':
      return `${formatCOP(p.amount)} / hora`;
    case 'from-monthly':
      return `desde ${formatCOP(p.amount)} / mes`;
    case 'custom':
      return 'A convenir';
  }
}

/** 1000 -> "1.000" (a count, not money). */
export function formatCount(n: number): string {
  return formatCOP(n).slice(1);
}

/** What HighBOS starts at: its base, for "desde" labels. */
export function highbosFromPrice(): Price {
  return { kind: 'monthly', amount: highbosPricing.base.amount };
}
