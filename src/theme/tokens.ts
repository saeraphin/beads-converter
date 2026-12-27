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
  headerHeight: rem(56),
  /** Bottom navigation, on phones only. */
  bottomNavHeight: rem(62),
  beadSwatch: { sm: rem(24), md: rem(44) },
  logo: rem(112),
  /** Longest side of the previews in the creations. */
  thumbnail: rem(120),
  /** Leaves room for the controls on small screens. */
  imagePreview: "60vh",
};

/** Distance from the bottom edge that clears the navigation and the phone's home indicator. */
export const aboveBottomNav =
  "calc(var(--app-shell-footer-offset, 0px) + env(safe-area-inset-bottom, 0px))";
