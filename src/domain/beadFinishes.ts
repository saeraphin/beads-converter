import type { BeadFinish } from "./types";

/*
 * How each finish is drawn over the flat color of a bead. Lengths and coordinates are
 * in bead radii, centered on the bead. The screen and saved images both read this file.
 * Only plain shapes and gradients: blur is too slow on large patterns.
 */

type Tone = "white" | "black";

export interface GradientStop {
  /** From 0 (start or center) to 1 (end or edge). */
  at: number;
  tone: Tone;
  opacity: number;
}

export interface Gradient {
  /** Linear ones go from the top-left to the bottom-right of the bead. */
  kind: "linear" | "radial";
  stops: readonly GradientStop[];
}

export const FINISH_GRADIENTS = {
  /** A sharp reflection, and a darker side away from the light. */
  metal: {
    kind: "linear",
    stops: [
      { at: 0.22, tone: "white", opacity: 0 },
      { at: 0.34, tone: "white", opacity: 0.8 },
      { at: 0.44, tone: "white", opacity: 0.8 },
      { at: 0.52, tone: "white", opacity: 0 },
      { at: 0.7, tone: "black", opacity: 0 },
      { at: 1, tone: "black", opacity: 0.25 },
    ],
  },
  /** Light goes through the center, color gathers at the edge. */
  drop: {
    kind: "radial",
    stops: [
      { at: 0, tone: "white", opacity: 0.65 },
      { at: 0.7, tone: "white", opacity: 0.15 },
      { at: 0.72, tone: "black", opacity: 0 },
      { at: 1, tone: "black", opacity: 0.25 },
    ],
  },
} satisfies Record<string, Gradient>;

export type GradientName = keyof typeof FINISH_GRADIENTS;
export const GRADIENT_NAMES = Object.keys(FINISH_GRADIENTS) as GradientName[];

/** A shape painted on the bead, never outside of it. */
export interface FinishMark {
  path: string;
  tone: Tone;
  opacity: number;
}

/** A line around the bead, in its own color. */
export interface GlowRing {
  width: number;
  opacity: number;
}

export interface FinishDrawing {
  /** Below 1, the bead leaves room for its glow. */
  scale: number;
  /** Widest first. */
  glow: readonly GlowRing[];
  /** Covers the whole bead. */
  gradient: GradientName | null;
  marks: readonly FinishMark[];
}

const PLAIN: FinishDrawing = { scale: 1, glow: [], gradient: null, marks: [] };

const drawings: Record<BeadFinish, FinishDrawing> = {
  opaque: PLAIN,
  neon: {
    ...PLAIN,
    scale: 0.8,
    glow: [
      { width: 0.68, opacity: 0.28 },
      { width: 0.36, opacity: 0.45 },
    ],
  },
  shiny: { ...PLAIN, gradient: "metal" },
  transparent: {
    ...PLAIN,
    gradient: "drop",
    marks: [
      // Reflection of a light
      {
        path: "M-.56 -.331A.227 .127 -40 0 1 -.212 -.623A.227 .127 -40 0 1 -.56 -.331Z",
        tone: "white",
        opacity: 0.9,
      },
    ],
  },
  watercolor: {
    ...PLAIN,
    // Three swirls, which cross the bead from side to side
    marks: [
      {
        path: "M-1.36 -.41C-.55 -1.18 .18 -.09 1.27 -.77L1.36 -1.36L-1.36 -1.36Z",
        tone: "white",
        opacity: 0.5,
      },
      {
        path: "M-1.36 .5C-.45 -.18 .27 .91 1.32 .14L1.36 .5C.36 1.23 -.45 .27 -1.36 .95Z",
        tone: "white",
        opacity: 0.5,
      },
      {
        path: "M-1.36 .09C-.55 -.59 .23 .41 1.32 -.32L1.32 -.14C.32 .64 -.5 -.32 -1.36 .32Z",
        tone: "black",
        opacity: 0.16,
      },
    ],
  },
};

export function finishDrawing(finish: BeadFinish): FinishDrawing {
  return drawings[finish];
}
