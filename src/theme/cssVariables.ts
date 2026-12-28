import type { CSSVariablesResolver } from "@mantine/core";
import { sizes } from "./tokens";

const between = (first: string, second: string) =>
  `color-mix(in srgb, var(--mantine-color-${first}), var(--mantine-color-${second}))`;

const darker = (color: string) =>
  `color-mix(in srgb, var(--mantine-color-${color}) 90%, var(--mantine-color-black))`;

/** Changes the Mantine colors whose contrast is below 4.5:1 for text. */
export const cssVariablesResolver: CSSVariablesResolver = () => ({
  variables: { "--touch-target": sizes.touchTarget },
  light: {
    "--mantine-color-dimmed": between("gray-6", "gray-7"),
    "--mantine-color-green-text": darker("green-9"),
    "--mantine-color-orange-text": darker("orange-9"),
  },
  dark: {
    "--mantine-color-dimmed": between("dark-1", "dark-2"),
    // Under white text
    "--mantine-color-cyan-filled": between("cyan-8", "cyan-9"),
    "--mantine-color-cyan-filled-hover": "var(--mantine-color-cyan-9)",
    "--mantine-color-red-filled": "var(--mantine-color-red-9)",
    "--mantine-color-red-filled-hover": "var(--mantine-color-red-8)",
    "--mantine-color-error": "var(--mantine-color-red-4)",
  },
});
