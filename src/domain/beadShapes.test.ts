import { expect, it } from "vitest";
import { beadPath } from "./beadShapes";
import { BEAD_SHAPES } from "./types";

const RADIUS = 2;

/** Every point of a path made of absolute M, L and Q commands. */
const pointsOf = (path: string) =>
  path
    .split(/[MLQZ ]/)
    .filter(Boolean)
    .map(Number)
    .reduce<[number, number][]>((points, value, index, all) => {
      if (index % 2) points.push([all[index - 1]!, value]);
      return points;
    }, []);

it("draws every shape differently", () => {
  expect(new Set(BEAD_SHAPES.map((shape) => beadPath(shape, RADIUS).outline)).size).toBe(4);
});

it("centers beads and keeps them inside their circle", () => {
  for (const shape of ["jewel", "polygon", "star"] as const) {
    const { outline, facets } = beadPath(shape, RADIUS);
    const points = pointsOf(outline);
    const total = points.reduce(([x, y], point) => [x + point[0], y + point[1]], [0, 0]);
    expect(total[0]).toBeCloseTo(0, 1);
    expect(total[1]).toBeCloseTo(0, 1);
    for (const [x, y] of [...points, ...pointsOf(facets ?? "")]) {
      expect(Math.hypot(x, y)).toBeLessThan(RADIUS + 0.01);
    }
  }
});
