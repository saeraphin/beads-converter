import { describe, expect, it } from "vitest";
import { defaultPalette } from "../data/palette";
import type { BeadColor } from "./types";
import {
  buildPalette,
  checkBeadDraft,
  dropBead,
  groupBeads,
  isPaletteChanges,
  NO_PALETTE_CHANGES,
  putBead,
  setTicked,
} from "./beadPalette";

const mint: BeadColor = {
  id: "mint-1",
  name: "Mint",
  hex: "#AAF0D1",
  shape: "round",
  finish: "opaque",
};
const build = (changes = NO_PALETTE_CHANGES) => buildPalette(defaultPalette, changes);

describe("palette changes", () => {
  it("starts with every default bead ticked", () => {
    expect(build()).toHaveLength(defaultPalette.length);
    expect(build().every(({ ticked, origin }) => ticked && origin === "default")).toBe(true);
  });

  it("unticks and ticks again", () => {
    const changes = setTicked(NO_PALETTE_CHANGES, ["1-1", "1-6", "1-1"], false);
    const unticked = build(changes).filter(({ ticked }) => !ticked);
    expect(unticked.map(({ id }) => id)).toEqual(["1-1", "1-6"]);
    expect(setTicked(changes, ["1-1", "1-6"], true)).toEqual(NO_PALETTE_CHANGES);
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
    const red = defaultPalette.find(({ id }) => id === "1-1")!;
    const changes = putBead(NO_PALETTE_CHANGES, { ...red, hex: "#FF0000" });
    expect(build(changes).map(({ id }) => id)).toEqual(defaultPalette.map(({ id }) => id));
    expect(build(changes).find(({ id }) => id === "1-1")).toMatchObject({
      hex: "#FF0000",
      origin: "edited",
    });
    expect(build(dropBead(changes, "1-1"))).toEqual(build());
  });
});

describe("bead form", () => {
  it("reports missing values", () => {
    expect(checkBeadDraft(mint)).toEqual({});
    expect(checkBeadDraft({ ...mint, name: " ", hex: "#12" })).toEqual({
      name: "noName",
      hex: "noColor",
    });
  });
});

it("groups beads by shape, then finish, without losing any", () => {
  const star: BeadColor = { ...mint, id: "star", shape: "star", finish: "neon" };
  expect(groupBeads([star, mint])).toEqual([
    { shape: "round", beads: [mint], finishes: [{ finish: "opaque", beads: [mint] }] },
    { shape: "star", beads: [star], finishes: [{ finish: "neon", beads: [star] }] },
  ]);
  const groups = groupBeads(defaultPalette);
  expect(groups.map(({ beads }) => beads.length)).toEqual([44, 8, 13, 32]);
  const listed = groups.flatMap(({ finishes }) => finishes.flatMap(({ beads }) => beads));
  expect(new Set(listed)).toEqual(new Set(defaultPalette));
});

it("recognizes valid saved data only", () => {
  const changes = putBead(setTicked(NO_PALETTE_CHANGES, ["1-1"], false), mint);
  expect(isPaletteChanges(JSON.parse(JSON.stringify(changes)))).toBe(true);
  for (const value of [
    null,
    [],
    {},
    { ...changes, version: 2 },
    { ...changes, untickedIds: [1] },
    { ...changes, beads: [{ ...mint, hex: "red" }] },
    { ...changes, beads: [{ ...mint, shape: "cube" }] },
    { ...changes, beads: [{ ...mint, finish: undefined }] },
    { ...changes, beads: [null] },
  ]) {
    expect(isPaletteChanges(value)).toBe(false);
  }
});
