import type { Appointment } from './types';
import { addDays, dateKeyOf } from './dates';

/** Weeks start on Monday (0 = Sunday, 1 = Monday). */
const WEEK_START = 1;

/** Midnight of the Monday that starts the week containing d. */
export function startOfWeek(d: Date): Date {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const diff = (x.getDay() - WEEK_START + 7) % 7;
  return addDays(x, -diff);
}

/** Seven consecutive days of the week containing anchor. */
export function weekDays(anchor: Date): Date[] {
  const start = startOfWeek(anchor);
  return Array.from({ length: 7 }, (_, i) => addDays(start, i));
}

/** Six full weeks (42 cells) covering the month of anchor, starting on the week start. */
export function monthGrid(anchor: Date): Date[] {
  const first = new Date(anchor.getFullYear(), anchor.getMonth(), 1);
  const start = startOfWeek(first);
  return Array.from({ length: 42 }, (_, i) => addDays(start, i));
}

/** Number of visible appointments per day (cancelled ones are hidden from the calendar counts). */
export function countsByDay(appointments: Appointment[]): Map<string, number> {
  const counts = new Map<string, number>();
  for (const a of appointments) {
    if (a.deletedAt || a.status === 'cancelled') continue;
    const key = dateKeyOf(a.start);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return counts;
}
