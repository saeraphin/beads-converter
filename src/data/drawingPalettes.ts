/**
 * Classic pixel art palettes, offered in the editor.
 * To add one, name it in src/i18n/locales under `draw.palettes`.
 */
export const DRAWING_PALETTES = {
  /** PICO-8 fantasy console, by Lexaloffle Games. CC-0: https://www.lexaloffle.com/pico-8.php?page=faq */
  pico8: [
    "#000000",
    "#1d2b53",
    "#7e2553",
    "#008751",
    "#ab5236",
    "#5f574f",
    "#c2c3c7",
    "#fff1e8",
    "#ff004d",
    "#ffa300",
    "#ffec27",
    "#00e436",
    "#29adff",
    "#83769c",
    "#ff77a8",
    "#ffccaa",
  ],
  /** Usual approximation of the screen of the first Game Boy. */
  gameBoy: ["#0f380f", "#306230", "#8bac0f", "#9bbc0f"],
} as const;

/** "drawing": colors of the drawing. "beads": beads the user owns. */
export const PALETTE_IDS = ["drawing", "beads", "pico8", "gameBoy"] as const;
export type PaletteId = (typeof PALETTE_IDS)[number];
