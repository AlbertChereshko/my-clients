import type { Appointment, Client } from './types';
import { parseLocal } from './dates';

/** Thresholds for client filters. Change here, not in components. */
export const FILTER_RULES = {
  recentDays: 30,
  frequentVisits: 5,
  frequentWindowDays: 365,
  inactiveDays: 60,
} as const;

export type ClientFilter = 'all' | 'recent' | 'frequent' | 'inactive';

export interface ClientStats {
  visits: number; // completed appointments
  visitsInWindow: number; // completed within frequentWindowDays
  lastVisit: Date | null; // latest COMPLETED appointment that has already started
  totalSpentCents: number; // sum of final price of completed appointments
}

const DAY_MS = 86_400_000;

export function computeClientStats(
  client: Client,
  appointments: Appointment[],
  now: Date,
): ClientStats {
  const mine = appointments.filter((a) => a.clientId === client.id && !a.deletedAt);
  const completed = mine.filter((a) => a.status === 'completed');
  const windowStart = now.getTime() - FILTER_RULES.frequentWindowDays * DAY_MS;

  let lastVisit: Date | null = null;
  for (const a of mine) {
    if (a.status !== 'completed') continue; // planned past visits are not counted until closed
    const started = parseLocal(a.start);
    if (started.getTime() <= now.getTime() && (!lastVisit || started > lastVisit)) {
      lastVisit = started;
    }
  }

  return {
    visits: completed.length,
    visitsInWindow: completed.filter((a) => parseLocal(a.start).getTime() >= windowStart).length,
    lastVisit,
    totalSpentCents: completed.reduce((sum, a) => sum + a.finalCents, 0),
  };
}

export function matchesFilter(filter: ClientFilter, stats: ClientStats, now: Date): boolean {
  const daysSinceLast = stats.lastVisit
    ? (now.getTime() - stats.lastVisit.getTime()) / DAY_MS
    : Infinity;

  switch (filter) {
    case 'recent':
      return daysSinceLast <= FILTER_RULES.recentDays;
    case 'frequent':
      return stats.visitsInWindow >= FILTER_RULES.frequentVisits;
    case 'inactive':
      return daysSinceLast > FILTER_RULES.inactiveDays;
    default:
      return true;
  }
}
