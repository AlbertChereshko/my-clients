import { describe, expect, it } from 'vitest';
import { calcDiscountCents, calcFinalCents, eurosToCents, formatEUR, formatEURExact } from './money';

describe('eurosToCents', () => {
  it('accepts comma and dot decimals', () => {
    expect(eurosToCents('45,5')).toBe(4550);
    expect(eurosToCents('45.50')).toBe(4550);
    expect(eurosToCents('45')).toBe(4500);
  });
  it('rejects empty, negative and non-numeric input', () => {
    expect(eurosToCents('')).toBeNull();
    expect(eurosToCents('-1')).toBeNull();
    expect(eurosToCents('abc')).toBeNull();
  });
});

describe('discounts', () => {
  it('applies a percentage to the price', () => {
    expect(calcDiscountCents(4500, 'percent', 10)).toBe(450);
  });
  it('applies a fixed euro amount given in cents', () => {
    expect(calcDiscountCents(4500, 'eur', 500)).toBe(500);
  });
  it('caps a fixed discount at the price', () => {
    expect(calcDiscountCents(4500, 'eur', 6000)).toBe(4500);
  });
  it('caps a percentage at 100', () => {
    expect(calcDiscountCents(4500, 'percent', 150)).toBe(4500);
  });
  it('returns zero when there is no discount', () => {
    expect(calcDiscountCents(4500, 'none', 0)).toBe(0);
  });
  it('never produces a negative final price', () => {
    expect(calcFinalCents(4500, 6000)).toBe(0);
    expect(calcFinalCents(4500, 450)).toBe(4050);
  });
});

describe('formatEUR', () => {
  it('shows whole euros with the symbol', () => {
    expect(formatEUR(14350, 'en-IE')).toBe('€144');
    expect(formatEUR(4000, 'en-IE')).toBe('€40');
  });
  it('keeps cents in the exact variant', () => {
    expect(formatEURExact(5850, 'en-IE')).toContain('58.50');
  });
});
