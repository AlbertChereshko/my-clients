import { describe, expect, it } from 'vitest';
import { applyQuickAction } from './quickActions';
import type { Appointment } from './types';

const base: Appointment = {
  id: 'ap-1',
  clientId: 'cl-1',
  serviceId: 'svc-1',
  start: '2026-12-02T10:00',
  durationMin: 60,
  priceCents: 4000,
  discountType: 'none',
  discountValue: 0,
  discountCents: 0,
  finalCents: 4000,
  status: 'planned',
  paymentStatus: 'unpaid',
  paymentMethod: null,
  paidCents: 0,
  notes: '',
  procedureNotes: '',
  deletedAt: null,
};

describe('applyQuickAction', () => {
  it('marks an appointment completed without touching payment', () => {
    const r = applyQuickAction(base, 'complete');
    expect(r.status).toBe('completed');
    expect(r.paymentStatus).toBe('unpaid');
  });

  it('marks paid with the full final price and the fallback method', () => {
    const r = applyQuickAction(base, 'paid', 'card');
    expect(r.paymentStatus).toBe('paid');
    expect(r.paidCents).toBe(4000);
    expect(r.paymentMethod).toBe('card');
  });

  it('keeps an existing payment method', () => {
    const r = applyQuickAction({ ...base, paymentMethod: 'cash' }, 'paid', 'card');
    expect(r.paymentMethod).toBe('cash');
  });

  it('marks no-show', () => {
    expect(applyQuickAction(base, 'no_show').status).toBe('no_show');
  });
});
