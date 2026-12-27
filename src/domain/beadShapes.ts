import type { BeadShape } from "./types";

const FULL_TURN = 2 * Math.PI;
/** Angle of the highest point. */
const TOP = -Math.PI / 2;
/** In millimetres or pixels: finer than anything visible. */
const PATH_DECIMALS = 3;
const JEWEL_SIDES = 8;
const POLYGON_SIDES = 6;
const STAR_BRANCHES = 5;
/** Thick branches leave room for the symbol. */
const STAR_INNER_RATIO = 0.62;
/** Part of each side that the rounded corners of the star take, at both ends. */
const STAR_CORNER_RATIO = 0.3;
/** Size of the flat top of a faceted bead. */
const JEWEL_TOP_RATIO = 0.62;

type Point = [x: number, y: number];

export interface BeadPath {
  /** SVG path around the bead, centered on 0. */
  outline: string;
  /** Edges inside the outline. */
  facets: string | null;
}

/** Corners at equal angles, clockwise. `radii` repeats around the center. */
function corners(count: number, radii: readonly number[], startAngle: number): Point[] {
  return Array.from({ length: count }, (_corner, index) => {
    const angle = startAngle + (index / count) * FULL_TURN;
    const radius = radii[index % radii.length]!;
    return [radius * Math.cos(angle), radius * Math.sin(angle)];
  });
}

const between = (from: Point, to: Point, ratio: number): Point => [
  from[0] + (to[0] - from[0]) * ratio,
  from[1] + (to[1] - from[1]) * ratio,
];
const text = (point: Point) => point.map((value) => value.toFixed(PATH_DECIMALS)).join(" ");
const closedPath = (points: readonly Point[]) => `M${points.map(text).join("L")}Z`;

function roundedPath(points: readonly Point[], cornerRatio: number): string {
  const sides = points.map((corner, index) => {
    const previous = points.at(index - 1)!;
    const next = points[(index + 1) % points.length]!;
    const start = between(corner, previous, cornerRatio);
    return `${text(start)}Q${text(corner)} ${text(between(corner, next, cornerRatio))}`;
  });
  return `M${sides.join("L")}Z`;
}

const drawings: Record<BeadShape, (radius: number) => BeadPath> = {
  round: (radius) => {
    const halfTurn = `A${radius} ${radius} 0 0 1`;
    return {
      outline: `M${-radius} 0${halfTurn} ${radius} 0${halfTurn} ${-radius} 0Z`,
      facets: null,
    };
  },
  jewel: (radius) => {
    // Flat side on top
    const start = TOP + FULL_TURN / JEWEL_SIDES / 2;
    const outer = corners(JEWEL_SIDES, [radius], start);
    const top = corners(JEWEL_SIDES, [radius * JEWEL_TOP_RATIO], start);
    const edges = outer.map((corner, index) => `M${text(corner)}L${text(top[index]!)}`);
    return { outline: closedPath(outer), facets: closedPath(top) + edges.join("") };
  },
  polygon: (radius) => ({
    outline: closedPath(corners(POLYGON_SIDES, [radius], TOP)),
    facets: null,
  }),
  star: (radius) => ({
    outline: roundedPath(
      corners(2 * STAR_BRANCHES, [radius, radius * STAR_INNER_RATIO], TOP),
      STAR_CORNER_RATIO,
    ),
    facets: null,
  }),
};

/** Boards repeat the same few drawings hundreds of times. */
const cache = new Map<string, BeadPath>();

/** Drawing of a bead that fits in a circle of this radius. */
export function beadPath(shape: BeadShape, radius: number): BeadPath {
  const key = `${shape} ${radius}`;
  const known = cache.get(key);
  if (known) return known;
  const path = drawings[shape](radius);
  cache.set(key, path);
  return path;
}
