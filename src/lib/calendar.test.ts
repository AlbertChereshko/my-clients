import { describe, expect, it } from 'vitest';
import { countsByDay, monthGrid, startOfWeek, weekDays } from './calendar';
import { toDateKey } from './dates';
import type { Appointment } from './types';

describe('calendar helpers', () => {
  it('starts the week on Monday', () => {
    // 2 Dec 2026 is a Wednesday, so its week starts on Monday 30 Nov
    expect(toDateKey(startOfWeek(new Date(2026, 11, 2)))).toBe('2026-11-30');
  });

  it('returns seven days beginning on Monday', () => {
    const days = weekDays(new Date(2026, 11, 2)).map(toDateKey);
    expect(days[0]).toBe('2026-11-30');
    expect(days[6]).toBe('2026-12-06');
  });

  it('covers the whole month with 42 cells', () => {
    const cells = monthGrid(new Date(2026, 11, 1)).map(toDateKey);
    expect(cells).toHaveLength(42);
    expect(cells).toContain('2026-12-01');
    expect(cells).toContain('2026-12-31');
    expect(cells[0]).toBe('2026-11-30');
  });

  it('counts visible appointments per day and skips cancelled ones', () => {
    const mk = (start: string, status: Appointment['status']) =>
      ({ start, status, deletedAt: null }) as unknown as Appointment;
    const counts = countsByDay([
      mk('2026-12-02T10:00', 'planned'),
      mk('2026-12-02T12:00', 'completed'),
      mk('2026-12-02T14:00', 'cancelled'),
    ]);
    expect(counts.get('2026-12-02')).toBe(2);
  });
});
