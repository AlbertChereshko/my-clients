import { addDays, toDateKey } from './dates';

/** WhatsApp link with a prefilled message. Digits only, international format without "+". */
export function whatsappUrl(phone: string, text: string): string {
  const digits = phone.replace(/\D/g, '');
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}

/**
 * Suggested date for the next visit: last visit plus N weeks,
 * but never earlier than today.
 */
export function suggestNextVisitKey(lastVisit: Date | null, now: Date, weeks = 4): string {
  if (!lastVisit) return toDateKey(now);
  const next = addDays(lastVisit, weeks * 7);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return toDateKey(next.getTime() < today.getTime() ? today : next);
}
