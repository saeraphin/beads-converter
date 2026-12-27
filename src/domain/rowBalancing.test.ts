import { describe, expect, it } from "vitest";
import { balanceRow } from "./rowBalancing";

/** Shows the beads as text, "." for an empty slot. */
const balance = (cells: string) =>
  balanceRow(Array.from(cells, (cell) => (cell === "." ? null : cell)))
    .map((source) => (source === null ? "." : cells[source]))
    .join("");

describe("balanceRow", () => {
  it("centers a shape by dropping one repeated cell", () => {
    expect(balance("KGGGGK")).toBe("KGGGK.");
  });

  it("keeps symmetric rows symmetric", () => {
    for (const row of ["KGGGK", "KRRKGGGGKRRK", "KKKKKK", "KRGGGRK"]) {
      const beads = balance(row).slice(0, -1);
      expect(beads).toBe(Array.from(beads).toReversed().join(""));
      expect(beads).toHaveLength(row.length - 1);
    }
  });

  it("leaves details of one or two cells alone", () => {
    for (const row of ["K", "KK", "KGKGKG", "KKGGKK", "K.KK.K"]) expect(balance(row)).toBe(row);
  });

  it("shortens the longest run, then the most central one", () => {
    expect(balance("KKKGGGGK")).toBe("KKKGGGK.");
    expect(balance("GGGKRRRKGGG")).toBe("GGGKRRKGGG.");
  });

  it("handles separate shapes on their own", () => {
    expect(balance("KKK.GGG..R.")).toBe("KK..GG...R.");
  });

  it("handles empty rows", () => {
    expect(balance("")).toBe("");
    expect(balance("...")).toBe("...");
  });
});
