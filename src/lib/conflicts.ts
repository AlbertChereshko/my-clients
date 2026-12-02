import type { Appointment } from './types';
import { endOf, parseLocal } from './dates';

/**
 * Returns active appointments that overlap the candidate time range.
 * Cancelled, no-show and deleted appointments never count as conflicts.
 * Used as a warning only, the user can still save.
 */
export function findConflicts(
  appointments: Appointment[],
  candidate: { start: string; durationMin: number; excludeId?: string },
): Appointment[] {
  const aStart = parseLocal(candidate.start).getTime();
  const aEnd = endOf(candidate.start, candidate.durationMin).getTime();

  return appointments.filter((other) => {
    if (other.id === candidate.excludeId) return false;
    if (!isBlocking(other)) return false;
    const bStart = parseLocal(other.start).getTime();
    const bEnd = endOf(other.start, other.durationMin).getTime();
    return aStart < bEnd && bStart < aEnd;
  });
}

/** An appointment blocks time unless it was cancelled, missed or deleted. */
export function isBlocking(a: Appointment): boolean {
  return !a.deletedAt && a.status !== 'cancelled' && a.status !== 'no_show';
}
