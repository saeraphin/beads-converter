import {
  AppShell,
  Button,
  ColorSwatch,
  Container,
  createTheme,
  Paper,
  rem,
  Title,
} from '@mantine/core';

/*
 * Single place for visual defaults. Screens and components should only use
 * theme tokens ("sm", "md"…) and override these when they really differ.
 */
export const theme = createTheme({
  primaryColor: 'cyan',
  primaryShade: { light: 9, dark: 7 },
  defaultRadius: 'md',
  components: {
    AppShell: AppShell.extend({
      defaultProps: {
        padding: 'md',
        header: { height: rem(56) },
        // Phone-only bottom navigation
        footer: { height: { base: rem(62), sm: 0 } },
      },
    }),
    // Comfortable touch targets
    Button: Button.extend({ defaultProps: { size: 'md' } }),
    ColorSwatch: ColorSwatch.extend({ defaultProps: { size: rem(44) } }),
    // Containers only limit the width; AppShell already adds the padding
    Container: Container.extend({ defaultProps: { size: 'md', p: 0, w: '100%' } }),
    Paper: Paper.extend({ defaultProps: { p: 'md', withBorder: true } }),
    Title: Title.extend({ defaultProps: { order: 1, size: 'h2' } }),
  },
});
