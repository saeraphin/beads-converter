import { describe, expect, it } from "vitest";
import { referenceBoard as board } from "../data/boards";
import { defaultPalette } from "../data/palette";
import { assignSymbols, countByBead } from "./beadCounts";
import { buildPalette, NO_PALETTE_CHANGES, setTicked } from "./beadPalette";
import { beadsOnBoard, matchColors, matchQuality, rankBeads } from "./colorMatching";
import {
  checkColor,
  chooseBead,
  countBeads,
  countEmptySlots,
  countSeamBeads,
  createPattern,
} from "./pattern";
import type { BeadColor, Pattern } from "./types";

const [RED, PALE_RED, WHITE] = ["#e8000b", "#d91e2a", "#fafaf7"];

const paletteWithout = (...ids: string[]) =>
  buildPalette(defaultPalette, setTicked(NO_PALETTE_CHANGES, ids, false));

const idsOf = (test: (bead: BeadColor) => boolean) =>
  defaultPalette.filter(test).map(({ id }) => id);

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
    expect(lineOf(RED)).toMatchObject({ bead: { id: "1-1" }, distance: 0, status: "suggested" });
    expect(lineOf(WHITE)).toMatchObject({ bead: { id: "1-14" }, shared: false });
  });

  it("only suggests round beads, but ranks every shape", () => {
    const starRed = "#e70012";
    const pattern = createPattern(board, { boardsX: 1, boardsY: 1 }, [[starRed]]);
    const { lineOf } = convert(pattern);
    expect(lineOf(starRed).ranking[0]!.bead.id).toBe("4-1");
    expect(lineOf(starRed).bead!.id).toBe("1-1");
    const chosen = { ...pattern, colorMapping: { [starRed]: "4-1" } };
    expect(convert(chosen).lineOf(starRed)).toMatchObject({
      bead: { id: "4-1" },
      status: "chosen",
      suggestion: { id: "1-1" },
    });
  });

  it("suggests nothing without a round bead, even for a removed choice", () => {
    const palette = paletteWithout(...idsOf(({ shape }) => shape === "round"));
    const { lineOf } = convert(choose({ [RED]: "1-1" }), palette);
    expect(lineOf(WHITE)).toMatchObject({ bead: null, status: "suggested", suggestion: null });
    expect(lineOf(RED)).toMatchObject({ bead: null, status: "unavailable" });
    expect(lineOf(RED).ranking).not.toEqual([]);
  });

  it("prefers an opaque bead when the difference is invisible", () => {
    const opaque: BeadColor = { id: "a", hex: "#0274be", shape: "round", finish: "opaque" };
    const neon: BeadColor = { id: "b", hex: "#0275ba", shape: "round", finish: "neon" };
    const pattern = createPattern(board, { boardsX: 1, boardsY: 1 }, [[neon.hex]]);
    const suggested = (beads: BeadColor[]) =>
      convert(pattern, buildPalette(beads, NO_PALETTE_CHANGES)).lineOf(neon.hex).bead!.id;
    expect(suggested([neon, opaque])).toBe("a");
    expect(suggested([neon])).toBe("b");
  });

  it.each([
    ["#ffffff", "1-14"],
    ["#f0f0f0", "1-14"],
    ["#000000", "1-16"],
    ["#1c1c1e", "1-16"],
    ["#ff0000", "1-1"],
    ["#ffff00", "1-3"],
    ["#0000ff", "1-6"],
  ])("gives %s the plain bead %s", (hex, id) => {
    const pattern = createPattern(board, { boardsX: 1, boardsY: 1 }, [[hex]]);
    expect(convert(pattern).lineOf(hex).bead!.id).toBe(id);
  });

  it("flags colors that share a bead and suggests a free, ticked, round one", () => {
    const rounds = convert(base)
      .lineOf(PALE_RED)
      .ranking.filter(({ bead }) => bead.shape === "round")
      .map(({ bead }) => bead.id);
    expect(rounds[0]).toBe("1-1");
    const { lineOf } = convert(base, paletteWithout(rounds[1]!));
    for (const hex of [RED, PALE_RED]) {
      expect(lineOf(hex)).toMatchObject({ bead: { id: "1-1" }, shared: true });
    }
    expect(lineOf(PALE_RED).alternative!.id).toBe(rounds[2]);
  });

  it("matches outlines and greys with neutral beads", () => {
    const [black, grey] = ["#000000", "#808080"];
    const pattern = createPattern(board, { boardsX: 1, boardsY: 1 }, [[black, grey]]);
    const { lineOf } = convert(pattern);
    expect(lineOf(black).bead!.id).toBe("1-16");
    expect(matchQuality(lineOf(black).distance!)).toBe("close");
    expect(lineOf(grey).bead!.id).toBe("1-15");
  });

  it("keeps the hue of a reddish brown", () => {
    expect(rankBeads("#af5a35", paletteWithout())[0]!.bead.nameKey).toMatch(/brown|copper/);
  });

  it("grades differences", () => {
    expect([0, 0.08, 0.3].map(matchQuality)).toEqual(["close", "similar", "far"]);
  });
});

describe("manual choices", () => {
  it("wins over the suggestion, including no bead", () => {
    const { lineOf, rows } = convert(choose({ [RED]: "1-6", [WHITE]: null }));
    expect(lineOf(RED)).toMatchObject({ bead: { id: "1-6" }, status: "chosen" });
    expect(lineOf(WHITE)).toMatchObject({ bead: null, distance: null, status: "chosen" });
    expect(rows[2]!.slice(0, 3).map((bead) => bead?.id)).toEqual(["1-6", "1-1", undefined]);
  });

  it("never shows an unticked bead, and restores the choice once ticked", () => {
    const pattern = choose({ [RED]: "1-6" });
    const { lineOf, ids } = convert(pattern, paletteWithout("1-6"));
    expect(ids.has("1-6")).toBe(false);
    expect(lineOf(RED)).toMatchObject({
      bead: { id: "1-1" },
      status: "unavailable",
      unavailableBead: { id: "1-6" },
    });
    expect(convert(pattern).lineOf(RED).bead!.id).toBe("1-6");
  });

  it("handles a choice whose bead was deleted", () => {
    expect(convert(choose({ [RED]: "gone" })).lineOf(RED)).toMatchObject({
      bead: { id: "1-1" },
      status: "unavailable",
      unavailableBead: null,
    });
  });

  it("leaves other choices and pure colors alone when beads change", () => {
    const pattern = choose({ [WHITE]: "1-16" });
    const before = structuredClone(pattern);
    const { lineOf } = convert(pattern, paletteWithout("1-1"));
    expect(lineOf(WHITE)).toMatchObject({ bead: { id: "1-16" }, status: "chosen" });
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
    expect(countEmptySlots(base, withoutWhite)).toBe(whites);
  });

  it("gives each bead its own symbol, in palette order", () => {
    const palette = paletteWithout();
    const symbols = assignSymbols(convert(base).rows, palette);
    expect([...symbols]).toEqual([
      ["1-1", "A"],
      ["1-14", "B"],
    ]);
    // More beads than readable characters
    const all = assignSymbols([[...palette, null]], palette);
    expect(all.size).toBeLessThan(palette.length);
    expect(new Set(all.values()).size).toBe(all.size);
  });

  it("applies beads set by hand first", () => {
    const pattern = { ...base, overrides: { "0,0": "1-9", "2,0": null, "2,1": "1-6" } };
    const { rows, ids } = convert(pattern, paletteWithout("1-6"));
    expect(rows[0]![0]!.id).toBe("1-9");
    expect(rows[2]![0]).toBeNull();
    expect(rows[2]![1]).not.toBeNull();
    expect(ids.has("1-6")).toBe(false);
  });
});

it("forgets that a color is checked when its bead changes or is missing", () => {
  const checked = checkColor(base, RED, "1-6");
  expect(convert(checked).lineOf(RED)).toMatchObject({ checked: true, status: "chosen" });
  expect(convert(checked).lineOf(WHITE).checked).toBe(false);
  expect(convert(checked, paletteWithout("1-6")).lineOf(RED).checked).toBe(false);
  expect(convert(chooseBead(checked, RED, "1-9")).lineOf(RED).checked).toBe(false);
  expect(checkColor(checked, RED, null).checkedColors).toEqual([RED]);
});
