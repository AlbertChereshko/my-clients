import type { Appointment } from './types';
import { endOf, parseLocal, toDateKey } from './dates';
import { isBlocking } from './conflicts';

/** Working hours and grid step for suggested start times. Change here if the working day changes. */
export const DAY_START = '09:00';
export const DAY_END = '20:00';
export const SLOT_STEP_MIN = 15;

const pad = (n: number) => String(n).padStart(2, '0');

/**
 * Start times ("HH:mm") on a given day where an appointment of durationMin fits
 * without overlapping blocking appointments. Past times today are skipped.
 */
export function freeSlots(
  dateKey: string,
  durationMin: number,
  appointments: Appointment[],
  excludeId: string | undefined,
  now: Date = new Date(),
): string[] {
  if (!durationMin || durationMin <= 0) return [];

  const dayStart = parseLocal(`${dateKey}T${DAY_START}`).getTime();
  const dayEnd = parseLocal(`${dateKey}T${DAY_END}`).getTime();
  const isToday = dateKey === toDateKey(now);
  const busy = appointments
    .filter((a) => a.id !== excludeId && isBlocking(a) && a.start.startsWith(dateKey))
    .map((a) => [parseLocal(a.start).getTime(), endOf(a.start, a.durationMin).getTime()] as const);

  const out: string[] = [];
  const step = SLOT_STEP_MIN * 60_000;
  const length = durationMin * 60_000;

  for (let t = dayStart; t + length <= dayEnd; t += step) {
    if (isToday && t < now.getTime()) continue;
    const end = t + length;
    if (busy.every(([s, e]) => !(t < e && s < end))) {
      const d = new Date(t);
      out.push(`${pad(d.getHours())}:${pad(d.getMinutes())}`);
    }
  }
  return out;
}
