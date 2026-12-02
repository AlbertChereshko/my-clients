import { describe, expect, it } from 'vitest';
import { buckets, periodRange, summarize } from './finance';
import type { Appointment } from './types';

const appt = (over: Partial<Appointment>): Appointment =>
  ({
    id: 'x', clientId: 'c', serviceId: 's1', start: '2026-12-02T10:00', durationMin: 60,
    priceCents: 4000, discountType: 'none', discountValue: 0, discountCents: 0, finalCents: 4000,
    status: 'completed', paymentStatus: 'paid', paymentMethod: 'cash', paidCents: 4000, notes: '',
    procedureNotes: '', deletedAt: null, ...over,
  }) as Appointment;

describe('periodRange', () => {
  it('month covers the calendar month with day buckets', () => {
    const r = periodRange('month', new Date(2026, 11, 2));
    expect(buckets(r)).toHaveLength(31);
  });
  it('year uses month buckets', () => {
    expect(buckets(periodRange('year', new Date(2026, 11, 2)))).toHaveLength(12);
  });
  it('week starts on Monday', () => {
    const r = periodRange('week', new Date(2026, 11, 2));
    expect(r.from.getDate()).toBe(30);
  });
});

describe('summarize', () => {
  const now = new Date(2026, 11, 2, 12);
  const range = periodRange('today', now);
  const list = [
    appt({ id: 'a', finalCents: 4500, paidCents: 4500, discountCents: 500, serviceId: 'nails', paymentMethod: 'card' }),
    appt({ id: 'b', finalCents: 5900, paidCents: 2950, paymentStatus: 'partial', serviceId: 'lash', paymentMethod: 'cash' }),
    appt({ id: 'c', status: 'planned', finalCents: 9000 }),
    appt({ id: 'd', status: 'no_show', finalCents: 3000 }),
    appt({ id: 'e', start: '2026-12-01T10:00', finalCents: 7000 }),
    appt({ id: 'f', deletedAt: '2026-12-02T09:00', finalCents: 1000 }),
  ];

  it('counts only completed visits of the period', () => {
    const s = summarize(list, range);
    expect(s.completedCount).toBe(2);
    expect(s.earnedCents).toBe(10400);
    expect(s.receivedCents).toBe(7450);
    expect(s.unpaidCents).toBe(2950);
    expect(s.discountCents).toBe(500);
  });

  it('computes average check and breakdowns', () => {
    const s = summarize(list, range);
    expect(s.avgCheckCents).toBe(5200);
    expect(s.byService[0].serviceId).toBe('lash');
    expect(s.byMethod).toEqual([
      { method: 'card', receivedCents: 4500 },
      { method: 'cash', receivedCents: 2950 },
    ]);
  });

  it('returns zero average when there are no visits', () => {
    expect(summarize([], range).avgCheckCents).toBe(0);
  });
});
