import { describe, expect, it } from 'vitest';
import { freeSlots } from './slots';
import type { Appointment } from './types';

const appt = (start: string, durationMin: number, status: Appointment['status'] = 'planned'): Appointment =>
  ({ id: start, start, durationMin, status, deletedAt: null } as unknown as Appointment);

const farPast = new Date('2026-01-01T08:00');

describe('freeSlots', () => {
  it('returns every 15-minute start inside working hours on an empty day', () => {
    const s = freeSlots('2026-12-10', 60, [], undefined, farPast);
    expect(s[0]).toBe('09:00');
    expect(s[s.length - 1]).toBe('19:00');
  });

  it('skips times that overlap a blocking appointment', () => {
    const s = freeSlots('2026-12-10', 60, [appt('2026-12-10T10:00', 60)], undefined, farPast);
    expect(s).not.toContain('09:30');
    expect(s).not.toContain('10:00');
    expect(s).not.toContain('10:45');
    expect(s).toContain('11:00');
  });

  it('ignores cancelled and no-show appointments', () => {
    const s = freeSlots(
      '2026-12-10',
      60,
      [appt('2026-12-10T10:00', 60, 'cancelled'), appt('2026-12-10T11:00', 60, 'no_show')],
      undefined,
      farPast,
    );
    expect(s).toContain('10:00');
    expect(s).toContain('11:00');
  });

  it('skips past times on today', () => {
    const s = freeSlots('2026-12-10', 30, [], undefined, new Date('2026-12-10T12:10'));
    expect(s[0]).toBe('12:15');
  });

  it('returns nothing for a zero duration', () => {
    expect(freeSlots('2026-12-10', 0, [], undefined, farPast)).toEqual([]);
  });
});
