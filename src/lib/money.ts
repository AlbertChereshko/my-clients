import type { DiscountType } from './types';

/** "45", "45,5", "45.50" -> cents. Returns null for invalid or negative input. */
export function eurosToCents(input: string): number | null {
  const normalized = input.trim().replace(',', '.');
  if (normalized === '') return null;
  const n = Number(normalized);
  if (!Number.isFinite(n) || n < 0) return null;
  return Math.round(n * 100);
}

/**
 * percent: value is an integer 0..100
 * eur:     value is in cents, capped at the price
 */
export function calcDiscountCents(priceCents: number, type: DiscountType, value: number): number {
  if (type === 'percent') {
    const pct = Math.min(Math.max(Math.round(value), 0), 100);
    return Math.round((priceCents * pct) / 100);
  }
  if (type === 'eur') {
    return Math.min(Math.max(Math.round(value), 0), priceCents);
  }
  return 0;
}

export function calcFinalCents(priceCents: number, discountCents: number): number {
  return Math.max(0, priceCents - discountCents);
}

/** Whole euros with a symbol, for lists and summaries: €143. Rounded for display only. */
export function formatEUR(cents: number, locale = 'en-IE'): string {
  return new Intl.NumberFormat(locale, { style: 'currency', currency: 'EUR', currencyDisplay: 'narrowSymbol', maximumFractionDigits: 0 }).format(Math.round(cents / 100));
}

/** Exact euros with cents, used where the amount must be precise: €58.50 */
export function formatEURExact(cents: number, locale = 'en-IE'): string {
  return new Intl.NumberFormat(locale, { style: 'currency', currency: 'EUR', currencyDisplay: 'narrowSymbol' }).format(cents / 100);
}
