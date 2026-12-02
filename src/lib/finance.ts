import type { Appointment, PaymentMethod } from './types';
import { addDays, toDateKey } from './dates';
import { startOfWeek } from './calendar';

export type Period = 'today' | 'week' | 'month' | 'year';
export const PERIODS: Period[] = ['today', 'week', 'month', 'year'];

export interface Range {
  from: Date; // inclusive, local midnight
  to: Date; // exclusive
  granularity: 'day' | 'month';
}

/** Calendar range for a period that contains `now`. Weeks start on Monday. */
export function periodRange(period: Period, now: Date): Range {
  const day = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  switch (period) {
    case 'today':
      return { from: day, to: addDays(day, 1), granularity: 'day' };
    case 'week': {
      const from = startOfWeek(now);
      return { from, to: addDays(from, 7), granularity: 'day' };
    }
    case 'month':
      return {
        from: new Date(now.getFullYear(), now.getMonth(), 1),
        to: new Date(now.getFullYear(), now.getMonth() + 1, 1),
        granularity: 'day',
      };
    case 'year':
      return {
        from: new Date(now.getFullYear(), 0, 1),
        to: new Date(now.getFullYear() + 1, 0, 1),
        granularity: 'month',
      };
  }
}

export interface FinanceSummary {
  earnedCents: number; // final price of completed appointments
  receivedCents: number; // money actually received (paid amounts)
  unpaidCents: number; // earned minus received, for completed appointments
  discountCents: number; // discounts given on completed appointments
  completedCount: number;
  avgCheckCents: number; // earned / completed, 0 when none
  byService: { serviceId: string; count: number; earnedCents: number }[];
  byMethod: { method: PaymentMethod; receivedCents: number }[];
  series: { key: string; earnedCents: number }[]; // every bucket in the range, zeros included
}

/** Bucket key for a date: "YYYY-MM-DD" for days, "YYYY-MM" for months. */
const keyFor = (d: Date, granularity: Range['granularity']) =>
  granularity === 'day' ? toDateKey(d) : toDateKey(d).slice(0, 7);

export function buckets(range: Range): string[] {
  const keys: string[] = [];
  if (range.granularity === 'month') {
    for (let m = 0; m < 12; m++) keys.push(keyFor(new Date(range.from.getFullYear(), m, 1), 'month'));
    return keys;
  }
  for (let d = range.from; d < range.to; d = addDays(d, 1)) keys.push(keyFor(d, 'day'));
  return keys;
}

export function summarize(appointments: Appointment[], range: Range): FinanceSummary {
  const inRange = appointments.filter((a) => {
    if (a.deletedAt || a.status !== 'completed') return false;
    const d = new Date(a.start);
    return d >= range.from && d < range.to;
  });

  const earnedCents = inRange.reduce((s, a) => s + a.finalCents, 0);
  const receivedCents = inRange.reduce((s, a) => s + a.paidCents, 0);
  const discountCents = inRange.reduce((s, a) => s + a.discountCents, 0);
  const completedCount = inRange.length;

  const serviceMap = new Map<string, { count: number; earnedCents: number }>();
  const methodMap = new Map<PaymentMethod, number>();
  const seriesMap = new Map<string, number>(buckets(range).map((k) => [k, 0]));

  for (const a of inRange) {
    const s = serviceMap.get(a.serviceId) ?? { count: 0, earnedCents: 0 };
    s.count += 1;
    s.earnedCents += a.finalCents;
    serviceMap.set(a.serviceId, s);

    if (a.paymentMethod && a.paidCents > 0) {
      methodMap.set(a.paymentMethod, (methodMap.get(a.paymentMethod) ?? 0) + a.paidCents);
    }

    const key = keyFor(new Date(a.start), range.granularity);
    if (seriesMap.has(key)) seriesMap.set(key, (seriesMap.get(key) ?? 0) + a.finalCents);
  }

  return {
    earnedCents,
    receivedCents,
    unpaidCents: Math.max(0, earnedCents - receivedCents),
    discountCents,
    completedCount,
    avgCheckCents: completedCount > 0 ? Math.round(earnedCents / completedCount) : 0,
    byService: [...serviceMap.entries()]
      .map(([serviceId, v]) => ({ serviceId, ...v }))
      .sort((a, b) => b.earnedCents - a.earnedCents),
    byMethod: [...methodMap.entries()]
      .map(([method, receivedCents]) => ({ method, receivedCents }))
      .sort((a, b) => b.receivedCents - a.receivedCents),
    series: [...seriesMap.entries()].map(([key, earnedCents]) => ({ key, earnedCents })),
  };
}

