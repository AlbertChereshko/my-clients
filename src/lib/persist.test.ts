import { describe, expect, it } from 'vitest';
import { parsePersisted } from './persist';

describe('parsePersisted', () => {
  it('returns null when nothing is stored', () => {
    expect(parsePersisted(null)).toBeNull();
    expect(parsePersisted('')).toBeNull();
  });

  it('returns null for broken JSON', () => {
    expect(parsePersisted('{not json')).toBeNull();
  });

  it('returns null when a list is missing', () => {
    expect(parsePersisted(JSON.stringify({ clients: [], services: [] }))).toBeNull();
  });

  it('returns the stored lists', () => {
    const raw = JSON.stringify({
      clients: [{ id: 'c1' }],
      services: [{ id: 's1' }],
      appointments: [],
    });
    expect(parsePersisted(raw)).toEqual({
      clients: [{ id: 'c1' }],
      services: [{ id: 's1' }],
      appointments: [],
    });
  });
});
