import { describe, expect, it } from "vitest";
import en from "../i18n/locales/en.json";
import { defaultPalette } from "./palette";

describe("default palette", () => {
  it("has 97 beads with unique references", () => {
    expect(defaultPalette).toHaveLength(97);
    expect(new Set(defaultPalette.map(({ id }) => id)).size).toBe(97);
  });

  it("matches the shape with the start of the reference", () => {
    const prefixes = { round: "1-", jewel: "2-", polygon: "3-", star: "4-" };
    for (const { id, shape } of defaultPalette) expect(id.startsWith(prefixes[shape])).toBe(true);
  });

  it("uses valid hex values", () => {
    for (const { hex } of defaultPalette) expect(hex).toMatch(/^#[0-9A-F]{6}$/);
  });

  it("has a translated name for every bead, and no unused name", () => {
    expect(new Set(defaultPalette.map(({ nameKey }) => nameKey))).toEqual(
      new Set(Object.keys(en.beads)),
    );
  });
});
