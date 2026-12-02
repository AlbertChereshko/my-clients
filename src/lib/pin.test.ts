import { describe, expect, it } from 'vitest';
import { isValidPinFormat } from './pin';

describe('isValidPinFormat', () => {
  it('accepts exactly four digits', () => {
    expect(isValidPinFormat('1234')).toBe(true);
    expect(isValidPinFormat('0000')).toBe(true);
  });
  it('rejects other lengths and letters', () => {
    expect(isValidPinFormat('123')).toBe(false);
    expect(isValidPinFormat('123456')).toBe(false);
    expect(isValidPinFormat('12a4')).toBe(false);
  });
});
