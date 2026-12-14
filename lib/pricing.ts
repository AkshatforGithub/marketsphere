export const COMMISSION_RATE = 0.1;

export type Line = { priceCents: number; qty: number };

export function subtotal(lines: Line[]): number {
  return lines.reduce((sum, l) => sum + l.priceCents * l.qty, 0);
}

export function discountAmount(subtotalCents: number, percent: number): number {
  if (percent <= 0) return 0;
  return Math.round((subtotalCents * Math.min(percent, 90)) / 100);
}

export function commission(lineTotalCents: number): number {
  return Math.round(lineTotalCents * COMMISSION_RATE);
}

export function formatPrice(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`;
}
