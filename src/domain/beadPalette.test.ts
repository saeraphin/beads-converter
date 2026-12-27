import { describe, expect, it } from "vitest";
import { defaultPalette } from "../data/palette";
import {
  buildPalette,
  checkBeadDraft,
  dropBead,
  isPaletteChanges,
  nextSymbol,
  NO_PALETTE_CHANGES,
  putBead,
  setTicked,
} from "./beadPalette";

const mint = { id: "mint-1", name: "Mint", hex: "#AAF0D1", symbol: "8", provisional: false };
const build = (changes = NO_PALETTE_CHANGES) => buildPalette(defaultPalette, changes);

describe("palette changes", () => {
  it("starts with every default bead ticked", () => {
    expect(build()).toHaveLength(defaultPalette.length);
    expect(build().every(({ ticked, origin }) => ticked && origin === "default")).toBe(true);
  });

  it("unticks and ticks again", () => {
    const changes = setTicked(NO_PALETTE_CHANGES, ["red", "blue", "red"], false);
    const unticked = build(changes).filter(({ ticked }) => !ticked);
    expect(unticked.map(({ id }) => id)).toEqual(["red", "blue"]);
    expect(setTicked(changes, ["red", "blue"], true)).toEqual(NO_PALETTE_CHANGES);
  });

  it("adds, edits, then deletes a bead", () => {
    const added = putBead(NO_PALETTE_CHANGES, mint);
    expect(build(added).at(-1)).toMatchObject({ ...mint, ticked: true, origin: "added" });
    const edited = putBead(added, { ...mint, hex: "#00FF00" });
    expect(build(edited)).toHaveLength(defaultPalette.length + 1);
    expect(build(edited).at(-1)!.hex).toBe("#00FF00");
    expect(dropBead(edited, mint.id)).toEqual(NO_PALETTE_CHANGES);
  });

  it("edits a default bead in place, then restores it", () => {
    const red = defaultPalette.find(({ id }) => id === "red")!;
    const changes = putBead(NO_PALETTE_CHANGES, { ...red, hex: "#FF0000" });
    expect(build(changes).map(({ id }) => id)).toEqual(defaultPalette.map(({ id }) => id));
    expect(build(changes).find(({ id }) => id === "red")).toMatchObject({
      hex: "#FF0000",
      origin: "edited",
    });
    expect(build(dropBead(changes, "red"))).toEqual(build());
  });
});

describe("bead form", () => {
  it("always suggests a free symbol", () => {
    let changes = NO_PALETTE_CHANGES;
    for (let index = 0; index < 12; index++) {
      const symbol = nextSymbol(build(changes));
      expect(checkBeadDraft({ ...mint, symbol }, build(changes))).toEqual({});
      changes = putBead(changes, { ...mint, id: `extra-${index}`, symbol });
    }
    expect(nextSymbol(build(changes))).toBe("");
  });

  it("reports missing values and a symbol already used", () => {
    expect(checkBeadDraft({ name: " ", hex: "#12", symbol: "" }, [])).toEqual({
      name: "noName",
      hex: "noColor",
      symbol: "noSymbol",
    });
    expect(checkBeadDraft({ ...mint, symbol: "A" }, build())).toEqual({ symbol: "symbolTaken" });
  });
});

it("recognizes valid saved data only", () => {
  const changes = putBead(setTicked(NO_PALETTE_CHANGES, ["red"], false), mint);
  expect(isPaletteChanges(JSON.parse(JSON.stringify(changes)))).toBe(true);
  for (const value of [
    null,
    [],
    {},
    { ...changes, version: 2 },
    { ...changes, untickedIds: [1] },
    { ...changes, beads: [{ ...mint, hex: "red" }] },
    { ...changes, beads: [null] },
  ]) {
    expect(isPaletteChanges(value)).toBe(false);
  }
});
