import { describe, expect, it } from 'vitest';
import { resolveDataMode } from './dataMode';

describe('resolveDataMode', () => {
  it('defaults to demo data', () => {
    expect(resolveDataMode(undefined, null)).toBe('demo');
  });

  it('uses the build setting when nothing is stored', () => {
    expect(resolveDataMode('empty', null)).toBe('empty');
    expect(resolveDataMode('demo', null)).toBe('demo');
  });

  it('lets a choice stored in Settings win over the build setting', () => {
    expect(resolveDataMode('empty', 'demo')).toBe('demo');
    expect(resolveDataMode(undefined, 'empty')).toBe('empty');
  });

  it('ignores unknown values', () => {
    expect(resolveDataMode('something', 'garbage')).toBe('demo');
  });
});
