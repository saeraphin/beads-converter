import { create } from "zustand";
import type { PaletteId } from "../data/drawingPalettes";
import { MIN_ZOOM, type DrawingTool } from "../domain/editor";
import { countBeads } from "../domain/pattern";
import type { Pattern } from "../domain/types";
import { clampZoom } from "../domain/zoom";
import { usePatternStore } from "./patternStore";

interface EditorState {
  tool: DrawingTool;
  /** #rrggbb, or null until one is chosen: the first color of the palette is used. */
  color: string | null;
  paletteId: PaletteId;
  zoom: number;
  setTool: (tool: DrawingTool) => void;
  /** Also switches to the pencil when the current tool does not use a color. */
  chooseColor: (color: string) => void;
  setPalette: (paletteId: PaletteId) => void;
  setZoom: (zoom: number) => void;
}

/** A blank board is there to be drawn on. Otherwise, drawing must be a choice. */
function settingsFor(pattern: Pattern | null): Pick<EditorState, "tool" | "color" | "paletteId"> {
  const isBlank = pattern !== null && countBeads(pattern.rows) === 0;
  return isBlank
    ? { tool: "pencil", color: null, paletteId: "beads" }
    : { tool: "move", color: null, paletteId: "drawing" };
}

/** Tools of the editor. They are not saved, and start afresh with each pattern. */
export const useEditorStore = create<EditorState>()((set) => {
  usePatternStore.subscribe((state, previous) => {
    if (state.id !== previous.id) set({ ...settingsFor(state.pattern), zoom: MIN_ZOOM });
  });

  return {
    ...settingsFor(usePatternStore.getState().pattern),
    zoom: MIN_ZOOM,
    setTool: (tool) => set({ tool }),
    chooseColor: (color) =>
      set(({ tool }) => ({
        color: color.toLowerCase(),
        tool: tool === "fill" ? "fill" : "pencil",
      })),
    setPalette: (paletteId) => set({ paletteId }),
    setZoom: (zoom) => set({ zoom: clampZoom(zoom) }),
  };
});
