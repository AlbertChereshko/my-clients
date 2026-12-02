import type { PaymentMethod } from './types';

// Remembers the last payment method, so a one-tap "Paid" uses it.
const KEY = 'mc.lastPaymentMethod';
const METHODS: PaymentMethod[] = ['cash', 'card', 'bank_transfer', 'other'];

export function getLastPaymentMethod(): PaymentMethod {
  try {
    const v = localStorage.getItem(KEY) as PaymentMethod | null;
    if (v && METHODS.includes(v)) return v;
  } catch {
    // storage unavailable, fall back to cash
  }
  return 'cash';
}

export function setLastPaymentMethod(method: PaymentMethod): void {
  try {
    localStorage.setItem(KEY, method);
  } catch {
    // ignore
  }
}
