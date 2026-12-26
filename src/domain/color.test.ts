import { expect, it } from 'vitest';
import { readableTextTone, relativeLuminance } from './color';

it('spans luminance from black to white', () => {
  expect(relativeLuminance('#000000')).toBe(0);
  expect(relativeLuminance('#FFFFFF')).toBeCloseTo(1, 10);
});

it('picks the most contrasting text tone', () => {
  expect(readableTextTone('#FAFAF7')).toBe('black');
  expect(readableTextTone('#1C1C1E')).toBe('white');
});
