import { describe, expect, it } from 'vitest';
import { computeClientStats, matchesFilter } from './clientStats';
import type { Appointment, Client } from './types';

const client: Client = {
  id: 'c1', name: 'Test', phone: '+385000000', email: '', instagram: '', whatsapp: '',
  birthday: null, notes: '', consentGiven: true, consentDate: '2026-01-01', deletedAt: null,
};
const now = new Date('2026-12-01T12:00:00');

function appt(id: string, start: string, status: Appointment['status'], finalCents = 4000): Appointment {
  return {
    id, clientId: 'c1', serviceId: 's1', start, durationMin: 60, priceCents: finalCents, discountType: 'none',
    discountValue: 0, discountCents: 0, finalCents, status, paymentStatus: 'paid', paymentMethod: 'cash',
    paidCents: finalCents, notes: '', procedureNotes: '', deletedAt: null,
  };
}

describe('computeClientStats', () => {
  it('counts only completed visits and sums their final price', () => {
    const list = [
      appt('1', '2026-11-20T10:00', 'completed', 5000),
      appt('2', '2026-11-10T10:00', 'completed', 3000),
      appt('3', '2026-11-15T10:00', 'cancelled', 9999),
    ];
    const stats = computeClientStats(client, list, now);
    expect(stats.visits).toBe(2);
    expect(stats.totalSpentCents).toBe(8000);
  });

  it('uses the latest completed appointment as last visit, ignoring planned and cancelled ones', () => {
    const list = [
      appt('1', '2026-11-20T10:00', 'completed'),
      appt('2', '2026-11-28T10:00', 'cancelled'),
      appt('4', '2026-11-29T10:00', 'planned'),
      appt('3', '2026-12-05T10:00', 'planned'),
    ];
    const stats = computeClientStats(client, list, now);
    expect(stats.lastVisit?.toISOString().slice(0, 10)).toBe(
      new Date('2026-11-20T10:00').toISOString().slice(0, 10),
    );
  });
});

describe('matchesFilter', () => {
  it('recent: last visit within 30 days', () => {
    const recent = computeClientStats(client, [appt('1', '2026-11-20T10:00', 'completed')], now);
    const old = computeClientStats(client, [appt('1', '2026-09-01T10:00', 'completed')], now);
    expect(matchesFilter('recent', recent, now)).toBe(true);
    expect(matchesFilter('recent', old, now)).toBe(false);
  });

  it('frequent: at least 5 completed visits in the last 365 days', () => {
    const list = ['2026-02-01', '2026-03-01', '2026-04-01', '2026-05-01', '2026-06-01'].map((d, i) =>
      appt(String(i), `${d}T10:00`, 'completed'),
    );
    expect(matchesFilter('frequent', computeClientStats(client, list, now), now)).toBe(true);
    expect(matchesFilter('frequent', computeClientStats(client, list.slice(0, 4), now), now)).toBe(false);
  });

  it('inactive: no visit in more than 60 days, or never visited', () => {
    expect(matchesFilter('inactive', computeClientStats(client, [], now), now)).toBe(true);
    const recent = computeClientStats(client, [appt('1', '2026-11-20T10:00', 'completed')], now);
    expect(matchesFilter('inactive', recent, now)).toBe(false);
  });
});
