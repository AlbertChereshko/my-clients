import { describe, expect, it } from 'vitest';
import { findConflicts } from './conflicts';
import type { Appointment } from './types';

const base: Appointment = {
  id: 'a1', clientId: 'c1', serviceId: 's1', start: '2026-12-02T10:00', durationMin: 60,
  priceCents: 4000, discountType: 'none', discountValue: 0, discountCents: 0, finalCents: 4000,
  status: 'planned', paymentStatus: 'unpaid', paymentMethod: null, paidCents: 0, notes: '', procedureNotes: '', deletedAt: null,
};

describe('findConflicts', () => {
  it('detects an overlapping appointment', () => {
    const result = findConflicts([base], { start: '2026-12-02T10:30', durationMin: 60 });
    expect(result.map((a) => a.id)).toEqual(['a1']);
  });
  it('does not treat back-to-back appointments as overlapping', () => {
    expect(findConflicts([base], { start: '2026-12-02T11:00', durationMin: 60 })).toHaveLength(0);
  });
  it('ignores cancelled and deleted appointments', () => {
    const cancelled = { ...base, id: 'a2', status: 'cancelled' as const };
    const deleted = { ...base, id: 'a3', deletedAt: '2026-12-01T10:00:00Z' };
    expect(findConflicts([cancelled, deleted], { start: '2026-12-02T10:00', durationMin: 60 })).toHaveLength(0);
  });
  it('ignores the appointment being edited', () => {
    expect(findConflicts([base], { start: '2026-12-02T10:00', durationMin: 60, excludeId: 'a1' })).toHaveLength(0);
  });
});
