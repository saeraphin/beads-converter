import {
  Button,
  Checkbox,
  ColorSwatch,
  Container,
  createTheme,
  Input,
  NumberInput,
  Paper,
  SegmentedControl,
  Switch,
  Title,
} from "@mantine/core";
import { colors, sizes } from "./tokens";
import touch from "./touch.module.css";

/** Visual defaults. Components only override them when they really differ. */
export const theme = createTheme({
  primaryColor: colors.primary,
  primaryShade: colors.primaryShade,
  defaultRadius: "md",
  components: {
    // Comfortable touch targets. Long labels go to the next line when text is enlarged
    Button: Button.extend({
      defaultProps: { size: "md" },
      styles: {
        root: {
          display: "inline-grid",
          alignContent: "center",
          height: "auto",
          minHeight: `max(var(--button-height), ${sizes.button})`,
        },
        label: {
          height: "auto",
          overflowWrap: "anywhere",
          whiteSpace: "normal",
          lineHeight: "var(--mantine-line-height-xs)",
        },
      },
    }),
    // Labels can be taller than the box, such as bead icons
    Checkbox: Checkbox.extend({
      classNames: { input: touch.box },
      styles: { body: { alignItems: "center" } },
    }),
    ColorSwatch: ColorSwatch.extend({ defaultProps: { size: sizes.beadIcon.md } }),
    // Containers only limit the width; the page already adds the padding
    Container: Container.extend({ defaultProps: { size: "md", p: 0, w: "100%" } }),
    // 16 px text: Safari on iPhone zooms the page when a smaller field gets the focus
    Input: Input.extend({ defaultProps: { size: "md" } }),
    // Arrows wide enough for a finger
    NumberInput: NumberInput.extend({
      defaultProps: { rightSectionWidth: sizes.touchTarget },
      styles: { controls: { maxWidth: "none" } },
    }),
    Paper: Paper.extend({ defaultProps: { p: "md", shadow: "md", withBorder: true } }),
    // Choices go to the next line rather than being cut off when text is enlarged
    SegmentedControl: SegmentedControl.extend({
      styles: { root: { flexWrap: "wrap" }, control: { flex: "1 0 auto" } },
    }),
    Switch: Switch.extend({ classNames: { input: touch.switch } }),
    Title: Title.extend({
      // Long words break when text is enlarged
      styles: { root: { overflowWrap: "break-word", hyphens: "auto" } },
      defaultProps: { order: 1, size: "h2" },
    }),
  },
});
