import { describe, expect, it } from "vitest";
import { mergeRow, spreadRow } from "./rowCentering";

type RowFunction = typeof spreadRow;

/** Shows the beads as text, "." for an empty slot. */
const show = (fit: RowFunction, cells: string) => {
  const colors = Array.from(cells, (cell) => (cell === "." ? null : cell));
  return fit(colors)
    .map((source) => (source === null ? "." : (colors[source] ?? ".")))
    .join("");
};

const SYMMETRIC = ["KGGK", "KGGGGK", "KKKGGKKK", "K.KK.K", "KK..KK", "KGGGK"];
const mirrored = (text: string) => Array.from(text).toReversed().join("");

describe("spreadRow", () => {
  it("turns two middle cells into three", () => {
    expect(show(spreadRow, "KGGK")).toBe("KGGGK");
    expect(show(spreadRow, "KK..KK")).toBe("KK...KK");
  });

  it("turns a single middle cell into two", () => {
    expect(show(spreadRow, "KGWGK")).toBe("KGWWGK");
  });

  it("repeats the plainer of two different middle cells", () => {
    expect(show(spreadRow, "KYYKKRYK")).toBe("KYYKKKRYK");
    expect(show(spreadRow, "KRKYYYYK")).toBe("KRKYYYYYK");
    expect(show(spreadRow, "KRRKYYYY")).toBe("KRRKYYYYY");
  });

  it("shows every cell, whatever the row", () => {
    for (const row of ["K", "KG", "KGWRB", "KGWRBY"]) {
      expect(new Set(show(spreadRow, row))).toEqual(new Set(row));
      expect(show(spreadRow, row)).toHaveLength(row.length + 1);
    }
  });

  it("keeps symmetric rows symmetric", () => {
    for (const row of [...SYMMETRIC, "KGWGK", "K.K"]) {
      expect(show(spreadRow, row)).toBe(mirrored(show(spreadRow, row)));
    }
  });
});

describe("mergeRow", () => {
  it("turns two middle cells into one", () => {
    expect(show(mergeRow, "KGGK")).toBe(".KGK.");
    expect(show(mergeRow, "KK..KK")).toBe(".KK.KK.");
  });

  it("uses the closest identical pair when the middle cells differ", () => {
    expect(show(mergeRow, "KRRKYYYY")).toBe(".KRRKYYY.");
    expect(show(mergeRow, "KGGWGRK")).toBe(".KGWGRK.");
  });

  it("changes nothing without identical neighbors", () => {
    expect(show(mergeRow, "KGWGK")).toBe(".KGWGK");
  });

  it("keeps symmetric rows symmetric", () => {
    for (const row of SYMMETRIC) {
      expect(show(mergeRow, row)).toBe(mirrored(show(mergeRow, row)));
    }
  });
});

it("handles empty rows", () => {
  for (const fit of [spreadRow, mergeRow]) {
    expect(show(fit, "")).toBe(".");
    expect(show(fit, "..")).toBe("...");
  }
});
