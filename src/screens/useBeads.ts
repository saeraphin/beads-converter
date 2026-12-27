import { useMemo } from "react";
import { assignSymbols } from "../domain/beadCounts";
import { beadsOnBoard, matchColors } from "../domain/colorMatching";
import type { Pattern } from "../domain/types";
import { usePaletteStore } from "../store/paletteStore";

/** Matches the colors of a pattern with the user's beads, and names these beads with a symbol. */
export function useBeads(pattern: Pattern | null) {
  const palette = usePaletteStore((state) => state.palette);
  return useMemo(() => {
    const matches = pattern ? matchColors(pattern, palette) : [];
    const beads = pattern ? beadsOnBoard(pattern, matches, palette) : [];
    return { matches, beads, symbols: assignSymbols(beads, palette) };
  }, [pattern, palette]);
}
