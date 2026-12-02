const pad = (n: number) => String(n).padStart(2, '0');

/** Local calendar date as "YYYY-MM-DD" */
export function toDateKey(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Local date+time as "YYYY-MM-DDTHH:mm" */
export function toDateTimeKey(d: Date): string {
  return `${toDateKey(d)}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** Parses "YYYY-MM-DDTHH:mm" as local time (ECMAScript treats forms without offset as local). */
export function parseLocal(value: string): Date {
  return new Date(value);
}

export function addDays(d: Date, n: number): Date {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
}

export function dateKeyOf(start: string): string {
  return start.slice(0, 10);
}

export function timeOf(start: string): string {
  return start.slice(11, 16);
}

export function endOf(start: string, durationMin: number): Date {
  return new Date(parseLocal(start).getTime() + durationMin * 60_000);
}

/** Hour-based greeting key, used with i18n */
export function greetingKey(hour: number): 'greeting.morning' | 'greeting.afternoon' | 'greeting.evening' {
  if (hour < 12) return 'greeting.morning';
  if (hour < 18) return 'greeting.afternoon';
  return 'greeting.evening';
}
