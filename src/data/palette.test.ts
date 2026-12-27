import { describe, expect, it } from "vitest";
import { BEAD_SHAPES } from "../domain/types";
import en from "../i18n/locales/en.json";
import { defaultPalette } from "./palette";

const shapeOf = (id: string) => defaultPalette.find((bead) => bead.id === id)?.shape;

describe("default palette", () => {
  it("has 97 beads with unique references", () => {
    expect(defaultPalette).toHaveLength(97);
    expect(new Set(defaultPalette.map(({ id }) => id)).size).toBe(97);
  });

  it("matches the shape with the start of the reference", () => {
    for (const { id } of defaultPalette) expect(id).toMatch(/^[1-4]-\d+$/);
    expect(["1-1", "2-1", "3-31", "4-1"].map(shapeOf)).toEqual(BEAD_SHAPES);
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
