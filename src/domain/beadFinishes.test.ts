import { expect, it } from "vitest";
import { FINISH_GRADIENTS, finishDrawing } from "./beadFinishes";
import { BEAD_FINISHES } from "./types";

it("draws every finish differently, and nothing over opaque beads", () => {
  const drawings = BEAD_FINISHES.map((finish) => JSON.stringify(finishDrawing(finish)));
  expect(new Set(drawings).size).toBe(BEAD_FINISHES.length);
  expect(finishDrawing("opaque")).toEqual({ scale: 1, glow: [], gradient: null, marks: [] });
});

it("keeps the glow inside the slot of the bead", () => {
  // Radius of a bead with the gap around it: 5 mm / 2, for a bead of 4.4 mm / 2
  const slot = 2.5 / 2.2;
  const { scale, glow } = finishDrawing("neon");
  for (const { width } of glow) expect(scale + width / 2).toBeLessThan(slot + 0.01);
});

it("orders gradient stops, as browsers require", () => {
  for (const { stops } of Object.values(FINISH_GRADIENTS)) {
    const positions = stops.map(({ at }) => at);
    expect(positions).toEqual(positions.toSorted((a, b) => a - b));
  }
});
