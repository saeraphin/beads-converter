import {
  Button,
  Checkbox,
  ColorSwatch,
  Container,
  createTheme,
  Input,
  Paper,
  Title,
} from "@mantine/core";
import { colors, sizes } from "./tokens";

/** Visual defaults. Components only override them when they really differ. */
export const theme = createTheme({
  primaryColor: colors.primary,
  primaryShade: colors.primaryShade,
  defaultRadius: "md",
  components: {
    // Comfortable touch targets
    Button: Button.extend({ defaultProps: { size: "md" } }),
    // Labels can be taller than the box, such as bead swatches
    Checkbox: Checkbox.extend({ styles: { body: { alignItems: "center" } } }),
    ColorSwatch: ColorSwatch.extend({ defaultProps: { size: sizes.beadSwatch.md } }),
    // Containers only limit the width; the page already adds the padding
    Container: Container.extend({ defaultProps: { size: "md", p: 0, w: "100%" } }),
    // 16 px text: Safari on iPhone zooms the page when a smaller field gets the focus
    Input: Input.extend({ defaultProps: { size: "md" } }),
    Paper: Paper.extend({ defaultProps: { p: "md", shadow: "md", withBorder: true } }),
    Title: Title.extend({ defaultProps: { order: 1, size: "h2" } }),
  },
});
