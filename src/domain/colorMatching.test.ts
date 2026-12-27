import { describe, expect, it } from "vitest";
import { referenceBoard as board } from "../data/boards";
import { defaultPalette } from "../data/palette";
import { countByBead } from "./beadCounts";
import { buildPalette, NO_PALETTE_CHANGES, setTicked } from "./beadPalette";
import { beadsOnBoard, matchColors, matchQuality, rankBeads } from "./colorMatching";
import { checkColor, chooseBead, countBeads, countSeamBeads, createPattern } from "./pattern";
import type { Pattern } from "./types";

const [RED, PALE_RED, WHITE] = ["#d91e2a", "#d02530", "#fafaf7"];

const paletteWithout = (...ids: string[]) =>
  buildPalette(defaultPalette, setTicked(NO_PALETTE_CHANGES, ids, false));

/** Two boards wide, filled with three colors in turn, first row empty. */
const base = createPattern(
  board,
  { boardsX: 2, boardsY: 1 },
  Array.from({ length: 26 }, (_row, row) =>
    Array.from({ length: row % 2 ? 43 : 44 }, (_col, col) =>
      row === 0 ? null : [RED, PALE_RED, WHITE][col % 3]!,
    ),
  ),
);
const choose = (colorMapping: Pattern["colorMapping"]): Pattern => ({ ...base, colorMapping });

function convert(pattern: Pattern, palette = paletteWithout()) {
  const matches = matchColors(pattern, palette);
  const lineOf = (hex: string) => matches.find(({ color }) => color.hex === hex)!;
  const rows = beadsOnBoard(pattern, matches, palette);
  return { lineOf, rows, ids: new Set(rows.flat().map((bead) => bead?.id ?? null)) };
}

describe("suggestions", () => {
  it("picks the closest bead", () => {
    const { lineOf } = convert(base);
    expect(lineOf(RED)).toMatchObject({ bead: { id: "red" }, distance: 0, status: "suggested" });
    expect(lineOf(WHITE)).toMatchObject({ bead: { id: "white" }, shared: false });
    for (const { id, hex } of defaultPalette) {
      expect(rankBeads(hex, paletteWithout())[0]!.bead.id).toBe(id);
    }
  });

  it("flags colors that share a bead and suggests a free, ticked one", () => {
    const ranking = convert(base)
      .lineOf(PALE_RED)
      .ranking.map(({ bead }) => bead.id);
    const { lineOf } = convert(base, paletteWithout(ranking[1]!));
    for (const hex of [RED, PALE_RED]) {
      expect(lineOf(hex)).toMatchObject({ bead: { id: "red" }, shared: true });
      expect(["red", "white", ranking[1]]).not.toContain(lineOf(hex).alternative!.id);
    }
    expect(lineOf(PALE_RED).alternative!.id).toBe(ranking[2]);
  });

  it("does not call the black bead far from pure black", () => {
    const [closest] = rankBeads("#000000", paletteWithout());
    expect(closest!.bead.id).toBe("black");
    expect(matchQuality(closest!.distance)).toBe("similar");
  });

  it("keeps the hue of a reddish brown", () => {
    expect(rankBeads("#af5a35", paletteWithout())[0]!.bead.id).toBe("dark_orange");
  });

  it("grades differences", () => {
    expect([0, 0.08, 0.3].map(matchQuality)).toEqual(["close", "similar", "far"]);
  });
});

describe("manual choices", () => {
  it("wins over the suggestion, including no bead", () => {
    const { lineOf, rows } = convert(choose({ [RED]: "blue", [WHITE]: null }));
    expect(lineOf(RED)).toMatchObject({ bead: { id: "blue" }, status: "chosen" });
    expect(lineOf(WHITE)).toMatchObject({ bead: null, distance: null, status: "chosen" });
    expect(rows[2]!.slice(0, 3).map((bead) => bead?.id)).toEqual(["blue", "red", undefined]);
  });

  it("never shows an unticked bead, and restores the choice once ticked", () => {
    const pattern = choose({ [RED]: "blue" });
    const { lineOf, ids } = convert(pattern, paletteWithout("blue"));
    expect(ids.has("blue")).toBe(false);
    expect(lineOf(RED)).toMatchObject({
      bead: { id: "red" },
      status: "unavailable",
      unavailableBead: { id: "blue" },
    });
    expect(convert(pattern).lineOf(RED).bead!.id).toBe("blue");
  });

  it("handles a choice whose bead was deleted", () => {
    expect(convert(choose({ [RED]: "gone" })).lineOf(RED)).toMatchObject({
      bead: { id: "red" },
      status: "unavailable",
      unavailableBead: null,
    });
  });

  it("leaves other choices and pure colors alone when beads change", () => {
    const pattern = choose({ [WHITE]: "black" });
    const before = structuredClone(pattern);
    const { lineOf } = convert(pattern, paletteWithout("red"));
    expect(lineOf(WHITE)).toMatchObject({ bead: { id: "black" }, status: "chosen" });
    expect(pattern).toEqual(before);
  });
});

describe("beads on the board", () => {
  it("works without any ticked bead", () => {
    const { lineOf, rows } = convert(base, paletteWithout(...defaultPalette.map(({ id }) => id)));
    expect(lineOf(RED)).toMatchObject({ bead: null, shared: false });
    expect(countBeads(rows)).toBe(0);
    expect(countByBead(rows)).toEqual([]);
  });

  it("counts every filled slot, seams included, except no bead", () => {
    const { rows } = convert(base);
    const total = countByBead(rows).reduce((sum, { count }) => sum + count, 0);
    expect(total).toBe(countBeads(base.rows));
    expect(countSeamBeads(rows, board, 2)).toBe(13);

    const whites = base.rows.flat().filter((id) => id === WHITE).length;
    const withoutWhite = convert(choose({ [WHITE]: null })).rows;
    expect(countBeads(withoutWhite)).toBe(total - whites);
  });

  it("applies beads set by hand first", () => {
    const pattern = { ...base, overrides: { "0,0": "green", "2,0": null, "2,1": "blue" } };
    const { rows, ids } = convert(pattern, paletteWithout("blue"));
    expect(rows[0]![0]!.id).toBe("green");
    expect(rows[2]![0]).toBeNull();
    expect(rows[2]![1]).not.toBeNull();
    expect(ids.has("blue")).toBe(false);
  });
});

it("forgets that a color is checked when its bead changes or is missing", () => {
  const checked = checkColor(base, RED, "blue");
  expect(convert(checked).lineOf(RED)).toMatchObject({ checked: true, status: "chosen" });
  expect(convert(checked).lineOf(WHITE).checked).toBe(false);
  expect(convert(checked, paletteWithout("blue")).lineOf(RED).checked).toBe(false);
  expect(convert(chooseBead(checked, RED, "green")).lineOf(RED).checked).toBe(false);
  expect(checkColor(checked, RED, null).checkedColors).toEqual([RED]);
});
