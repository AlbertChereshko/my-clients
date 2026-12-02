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
