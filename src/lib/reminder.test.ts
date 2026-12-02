import { describe, expect, it } from 'vitest';
import { suggestNextVisitKey, whatsappUrl } from './reminder';

describe('whatsappUrl', () => {
  it('keeps digits only and encodes the text', () => {
    expect(whatsappUrl('+385 91 234 5678', 'Hi & bye')).toBe('https://wa.me/385912345678?text=Hi%20%26%20bye');
  });
});

describe('suggestNextVisitKey', () => {
  it('adds four weeks to the last visit by default', () => {
    expect(suggestNextVisitKey(new Date(2026, 10, 1), new Date(2026, 10, 2))).toBe('2026-11-29');
  });

  it('never suggests a date before today', () => {
    expect(suggestNextVisitKey(new Date(2026, 0, 1), new Date(2026, 11, 2))).toBe('2026-12-02');
  });

  it('returns today when there was no visit', () => {
    expect(suggestNextVisitKey(null, new Date(2026, 11, 2))).toBe('2026-12-02');
  });
});
