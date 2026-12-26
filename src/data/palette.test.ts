import { describe, expect, it } from "vitest";
import en from "../i18n/locales/en.json";
import { defaultPalette } from "./palette";

describe("default palette", () => {
  it("has 30 colors with unique ids and symbols", () => {
    expect(defaultPalette).toHaveLength(30);
    expect(new Set(defaultPalette.map((color) => color.id)).size).toBe(30);
    expect(new Set(defaultPalette.map((color) => color.symbol)).size).toBe(30);
  });

  it("uses valid, provisional hex values", () => {
    for (const color of defaultPalette) {
      expect(color.hex).toMatch(/^#[0-9A-F]{6}$/);
      expect(color.provisional).toBe(true);
    }
  });

  it("has exactly one translated name per color", () => {
    expect(new Set(Object.keys(en.beads))).toEqual(
      new Set(defaultPalette.map((color) => color.id)),
    );
  });
});
