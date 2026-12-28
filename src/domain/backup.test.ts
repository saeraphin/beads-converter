import { describe, expect, it } from "vitest";
import { referenceBoard as board } from "../data/boards";
import { defaultPalette } from "../data/palette";
import { checkBackup, customBeadsOf, planImport } from "./backup";
import { buildPalette, importBeads, NO_PALETTE_CHANGES, putBead } from "./beadPalette";
import type { Creation } from "./creation";
import { createPattern } from "./pattern";
import type { BeadColor } from "./types";

const mint: BeadColor = {
  id: "mint-1",
  name: "Mint",
  hex: "#AAF0D1",
  shape: "round",
  finish: "opaque",
};
const pattern = createPattern(board, { boardsX: 1, boardsY: 1 }, [["#aaf0d1", "#000000"]]);
const creation: Creation = {
  id: "a",
  name: "Cactus",
  createdAt: 1,
  updatedAt: 2,
  pattern,
  source: null,
};

const plan = (incoming: Creation[], existing: Creation[], ids = existing.map(({ id }) => id)) =>
  planImport(
    incoming.map((item) => ({ creation: item })),
    existing,
    ids,
    () => "new",
  );

describe("import plan", () => {
  const changed = { ...creation, pattern: { ...pattern, colorMapping: { "#000000": "red" } } };

  it("adds a creation as it was", () => {
    expect(plan([creation], [])).toEqual({
      items: [{ creation }],
      added: 1,
      copies: 0,
      ignored: 0,
    });
  });

  it("ignores the same work, even renamed or under another id", () => {
    for (const other of [{ name: "Desert" }, { id: "b" }, { updatedAt: 9 }]) {
      expect(plan([creation], [{ ...creation, ...other }])).toMatchObject({
        items: [],
        ignored: 1,
      });
    }
  });

  it("adds another version as a copy, only once", () => {
    const first = plan([changed], [creation]);
    expect(first).toMatchObject({ copies: 1, added: 0 });
    const [copy] = first.items;
    expect(copy!.creation).toEqual({ ...changed, id: "new", name: "Cactus (2)" });
    expect(plan([changed], [creation, copy!.creation])).toMatchObject({ items: [], ignored: 1 });
  });

  it("does not take the id of an unreadable creation", () => {
    const { items, added } = plan([creation], [], ["a"]);
    expect(added).toBe(1);
    expect(items[0]!.creation).toEqual({ ...creation, id: "new" });
  });
});

describe("beads in a file", () => {
  const withMint = putBead(NO_PALETTE_CHANGES, mint);
  const file = { beads: [mint], untickedIds: null };

  it("exports the custom beads that the pattern shows", () => {
    const changes = putBead(withMint, { ...mint, id: "unused", hex: "#FF0000" });
    expect(customBeadsOf(pattern, buildPalette(defaultPalette, changes))).toEqual([mint]);
  });

  it("adds missing beads, only once", () => {
    expect(importBeads(defaultPalette, NO_PALETTE_CHANGES, file)).toEqual({
      changes: withMint,
      added: 1,
      kept: [],
      otherUntickedIds: null,
    });
    expect(importBeads(defaultPalette, withMint, file)).toEqual({
      changes: withMint,
      added: 0,
      kept: [],
      otherUntickedIds: null,
    });
  });

  it("keeps the user's version of a bead", () => {
    const own = { ...mint, hex: "#00FF00" };
    const changes = putBead(NO_PALETTE_CHANGES, own);
    const result = importBeads(defaultPalette, changes, file);
    expect(result).toMatchObject({ changes, added: 0, kept: [own] });
    const star: BeadColor = { ...mint, shape: "star" };
    expect(importBeads(defaultPalette, withMint, { ...file, beads: [star] }).kept).toHaveLength(1);
    const red = { ...defaultPalette.find(({ id }) => id === "1-1")!, hex: "#FF0000" };
    const { kept } = importBeads(defaultPalette, NO_PALETTE_CHANGES, { ...file, beads: [red] });
    expect(kept.map(({ id }) => id)).toEqual(["1-1"]);
  });

  it("restores unticked beads from a full backup, unless the user changed theirs", () => {
    const full = { beads: [mint], untickedIds: ["1-1"] };
    const restored = importBeads(defaultPalette, NO_PALETTE_CHANGES, full).changes;
    expect(restored).toEqual({ ...withMint, untickedIds: ["1-1"] });
    const own = { ...NO_PALETTE_CHANGES, untickedIds: ["1-6"] };
    const kept = importBeads(defaultPalette, own, full);
    expect(kept.changes.untickedIds).toEqual(["1-6"]);
    expect(kept.otherUntickedIds).toEqual(["1-1"]);
  });
});

it("refuses damaged files and unknown versions", () => {
  const { pattern: _pattern, ...details } = creation;
  const record = {
    ...details,
    version: 1,
    boardId: board.id,
    boardsX: 1,
    boardsY: 1,
    colorMapping: {},
    overrides: {},
    beads: "AAAA",
  };
  const backup = {
    format: "beads-converter-backup",
    version: 2,
    creations: [{ record, image: null }],
    beads: [mint],
    untickedIds: null,
  };
  expect(checkBackup(backup)).toBe(backup);
  expect(checkBackup({ ...backup, version: 1 })).toBe("unknownVersion");
  const withRecord = (changes: object) => ({ creations: [{ record: { ...record, ...changes } }] });
  for (const changes of [
    { format: "other" },
    { creations: {} },
    { creations: [null] },
    { creations: [{ record, image: { type: "image/png" } }] },
    withRecord({ boardsX: 1000 }),
    withRecord({ beads: 3 }),
    withRecord({ name: undefined }),
    { beads: [{ ...mint, hex: "red" }] },
    { untickedIds: [1] },
    { untickedIds: undefined },
  ]) {
    expect(checkBackup({ ...backup, ...changes })).toBe("damaged");
  }
  for (const value of [null, 3, [], {}]) expect(checkBackup(value)).toBe("damaged");
});
