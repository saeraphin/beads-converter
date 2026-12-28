/* How beads are drawn, on screen, on paper and in saved images. */

/** Gap that keeps neighboring beads visually separate. */
export const BEAD_GAP_MM = 0.6;
/** Fits one character inside a bead. */
export const SYMBOL_SIZE_MM = 2.8;

/** The edges of faceted beads stay discreet behind the symbol. */
export const FACET_OPACITY = 0.5;
/** Width of the line around symbols on beads with reflections, for a symbol of size 1. */
export const SYMBOL_OUTLINE_RATIO = 0.2;
export const SYMBOL_OUTLINE_OPACITY = 0.55;

/** Sharp when zooming in on a phone. */
export const PICTURE_PIXELS_PER_MM = 20;
/** White space around the drawing. */
export const PICTURE_MARGIN_MM = 5;

/** Small previews are drawn for the sharpest phone screens. */
export const PREVIEW_PIXEL_RATIO = 3;
/** On screen. Beads of small drawings are not shown larger than this. */
export const PREVIEW_PIXELS_PER_MM = 5;
/** Limits the memory used by a long list. Fills the preview at `PREVIEW_PIXEL_RATIO`. */
export const PREVIEW_MAX_PIXELS = 360 ** 2;
export const PREVIEW_MARGIN_MM = 0.5;
/** Beads touch each other: with a gap, large patterns look faded. */
export const PREVIEW_GAP_MM = 0;
/** Line around a bead of radius 1. */
export const PREVIEW_OUTLINE_RATIO = 0.1;
export const PREVIEW_OUTLINE_OPACITY = 0.6;
