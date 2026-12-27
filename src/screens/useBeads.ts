import { useMemo } from "react";
import { beadsOnBoard, matchColors } from "../domain/colorMatching";
import type { Pattern } from "../domain/types";
import { usePaletteStore } from "../store/paletteStore";

/** Matches the colors of a pattern with the user's beads. */
export function useBeads(pattern: Pattern | null) {
  const palette = usePaletteStore((state) => state.palette);
  return useMemo(() => {
    const matches = pattern ? matchColors(pattern, palette) : [];
    return { matches, beads: pattern ? beadsOnBoard(pattern, matches, palette) : [] };
  }, [pattern, palette]);
}
