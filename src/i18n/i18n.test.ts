import { describe, expect, it } from 'vitest';
import en from './en.json';
import ru from './ru.json';
import uk from './uk.json';
import de from './de.json';

type Dict = Record<string, unknown>;

/** Every key path in a dictionary, e.g. "today.pastOpen" */
function paths(obj: Dict, prefix = ''): string[] {
  return Object.entries(obj).flatMap(([k, v]) =>
    v && typeof v === 'object' ? paths(v as Dict, `${prefix}${k}.`) : [`${prefix}${k}`],
  );
}

const enKeys = paths(en as Dict).sort();

describe('translations', () => {
  for (const [name, dict] of Object.entries({ ru, uk, de })) {
    it(`${name} has every English key`, () => {
      const keys = paths(dict as Dict);
      expect(keys.sort()).toEqual(enKeys);
    });

    it(`${name} has no empty strings`, () => {
      const empty = paths(dict as Dict).filter((k) => {
        const value = k.split('.').reduce<unknown>((n, p) => (n as Dict)[p], dict);
        return typeof value !== 'string' || value.trim() === '';
      });
      expect(empty).toEqual([]);
    });
  }
});

describe('help lists', () => {
  const sets = { en, ru, uk, de } as Record<string, Record<string, unknown>>;
  it('has non-empty string arrays for every help list in all languages', () => {
    for (const [lang, dict] of Object.entries(sets)) {
      const help = dict.help as Record<string, unknown>;
      for (const key of ['master', 'client', 'done', 'next', 'later', 'how']) {
        const list = help[key];
        expect(Array.isArray(list), lang + ' help.' + key).toBe(true);
        const items = list as string[];
        expect(items.length, lang + ' help.' + key).toBeGreaterThan(0);
        expect(items.every((i) => typeof i === 'string' && i.trim().length > 0), lang + ' help.' + key).toBe(true);
      }
    }
  });
});
