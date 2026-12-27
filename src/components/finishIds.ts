import type { GradientName } from "../domain/beadFinishes";
import type { BeadShape } from "../domain/types";

/** Ids of the elements of `FinishDefs`. */
export const gradientId = (name: GradientName) => `bead-gradient-${name}`;
export const clipId = (shape: BeadShape) => `bead-clip-${shape}`;
