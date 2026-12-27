import {
  Affix,
  AppShell,
  Button,
  Checkbox,
  ColorSwatch,
  Container,
  createTheme,
  Paper,
  Title,
} from "@mantine/core";
import { aboveBottomNav, colors, sizes } from "./tokens";

/** Visual defaults. Components only override them when they really differ. */
export const theme = createTheme({
  primaryColor: colors.primary,
  primaryShade: colors.primaryShade,
  defaultRadius: "md",
  components: {
    Affix: Affix.extend({
      defaultProps: { position: { bottom: aboveBottomNav, left: 0, right: 0 }, p: "md" },
    }),
    AppShell: AppShell.extend({
      defaultProps: {
        padding: "md",
        header: { height: sizes.headerHeight },
        footer: { height: { base: sizes.bottomNavHeight, sm: 0 } },
      },
    }),
    // Comfortable touch targets
    Button: Button.extend({ defaultProps: { size: "md" } }),
    // Labels can be taller than the box, such as bead swatches
    Checkbox: Checkbox.extend({ styles: { body: { alignItems: "center" } } }),
    ColorSwatch: ColorSwatch.extend({ defaultProps: { size: sizes.beadSwatch.md } }),
    // Containers only limit the width; AppShell already adds the padding
    Container: Container.extend({ defaultProps: { size: "md", p: 0, w: "100%" } }),
    Paper: Paper.extend({ defaultProps: { p: "md", shadow: "md", withBorder: true } }),
    Title: Title.extend({ defaultProps: { order: 1, size: "h2" } }),
  },
});
