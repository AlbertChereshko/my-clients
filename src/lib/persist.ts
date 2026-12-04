import type { DemoData } from '../data/demo';

// Data of the empty mode survives page reloads, so a master can practise without losing entries.
const KEY = 'mc.data';

/** Reads stored data. Returns null for missing, broken or incomplete data. */
export function parsePersisted(raw: string | null): DemoData | null {
  if (!raw) return null;
  try {
    const value = JSON.parse(raw) as Partial<DemoData>;
    if (Array.isArray(value.clients) && Array.isArray(value.services) && Array.isArray(value.appointments)) {
      return { clients: value.clients, services: value.services, appointments: value.appointments };
    }
  } catch {
    // broken JSON: start from a clean base instead
  }
  return null;
}

export function loadPersisted(): DemoData | null {
  try {
    return parsePersisted(localStorage.getItem(KEY));
  } catch {
    return null;
  }
}

export function savePersisted(data: DemoData): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    // storage full or unavailable: the data stays in memory for this session
  }
}

export function clearPersisted(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // ignore
  }
}
