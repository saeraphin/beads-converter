import { describe, expect, it } from 'vitest';
import { readableTextColor } from '../domain/color';
import en from '../i18n/locales/en.json';
import { defaultPalette } from './palette';

describe('default palette', () => {
  it('has 30 colors with unique ids and symbols', () => {
    expect(defaultPalette).toHaveLength(30);
    expect(new Set(defaultPalette.map((color) => color.id)).size).toBe(30);
    expect(new Set(defaultPalette.map((color) => color.symbol)).size).toBe(30);
  });

  it('uses valid, provisional hex values', () => {
    for (const color of defaultPalette) {
      expect(color.hex).toMatch(/^#[0-9A-F]{6}$/);
      expect(color.provisional).toBe(true);
    }
  });

  it('has exactly one translated name per color', () => {
    expect(Object.keys(en.beads).sort()).toEqual(defaultPalette.map((color) => color.id).sort());
  });
});

describe('readableTextColor', () => {
  it('picks the most contrasting text color', () => {
    expect(readableTextColor('#FAFAF7')).toBe('#000000');
    expect(readableTextColor('#1C1C1E')).toBe('#FFFFFF');
  });
});
