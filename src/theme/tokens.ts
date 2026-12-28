import { DEFAULT_THEME, rem } from "@mantine/core";

/*
 * Design tokens that Mantine does not provide.
 * This is the only file allowed to hold raw UI sizes.
 */

const PRIMARY_COLOR = "cyan";
const PRIMARY_SHADE = { light: 9, dark: 7 } as const;

export const colors = {
  primary: PRIMARY_COLOR,
  primaryShade: PRIMARY_SHADE,
  /** For places that cannot read CSS variables, such as the app manifest. */
  brand: DEFAULT_THEME.colors[PRIMARY_COLOR][PRIMARY_SHADE.light],
  splashBackground: DEFAULT_THEME.white,
};

export const sizes = {
  /** Recommended by Apple for a finger. */
  touchTarget: rem(44),
  /** Shortest button, for secondary actions. */
  button: rem(36),
  /** Full screen, even when the browser bars of a phone show or hide. */
  page: "100dvh",
  navIcon: rem(24),
  /** Four names must fit side by side on a phone, even when text is enlarged. */
  navText: "min(var(--mantine-font-size-xs), 4vw)",
  /** As tall as small text. */
  inlineIcon: rem(14),
  beadIcon: { sm: rem(24), md: rem(44) },
  /** Smallest width of each side of a color match: side by side on phones, unless text is enlarged. */
  matchSide: rem(92),
  /** Small enough to show a whole palette, large enough for a finger. */
  paletteColor: rem(36),
  floatingButton: rem(56),
  /** Fits the narrowest phones, with 6 colors per line. */
  colorMenu: rem(304),
  /** Shows part of the next option, so that the list looks scrollable. */
  optionList: rem(260),
  logo: rem(112),
  /** Longest side of the previews in the creations. */
  thumbnail: rem(120),
  /** Fixed, so that the page does not jump while the image is drawn. */
  picture: rem(320),
  /** Largest side of the square around the imported image. */
  imagePreview: rem(480),
};

const SAFE_TOP = "env(safe-area-inset-top, 0px)";

/** Screen edges covered by the notch or the home indicator of phones. */
export const safeArea = {
  top: SAFE_TOP,
  topWithPadding: `calc(${SAFE_TOP} + var(--mantine-spacing-md))`,
  bottom: "env(safe-area-inset-bottom, 0px)",
};
