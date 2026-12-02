import type { Appointment, PaymentMethod } from './types';
import { getLastPaymentMethod } from './prefs';

export type QuickAction = 'complete' | 'paid' | 'no_show';

/**
 * One-tap changes from the list. Pure function: returns the updated appointment,
 * the caller saves it. Keeps an existing payment method, otherwise uses the last one used.
 */
export function applyQuickAction(
  a: Appointment,
  action: QuickAction,
  fallbackMethod: PaymentMethod = getLastPaymentMethod(),
): Appointment {
  switch (action) {
    case 'complete':
      return { ...a, status: 'completed' };
    case 'no_show':
      return { ...a, status: 'no_show' };
    case 'paid':
      return {
        ...a,
        paymentStatus: 'paid',
        paidCents: a.finalCents,
        paymentMethod: a.paymentMethod ?? fallbackMethod,
      };
  }
}
