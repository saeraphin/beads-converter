import type { BeadColor } from '../domain/types';

/*
 * APPROXIMATE colors, not official values. Edit them freely.
 * Ids and hex values come from https://github.com/janowak/aquabeads-skill (MIT),
 * see NOTICES.md. Names live in src/i18n/locales, keyed by id.
 *
 * Symbols are unique and skip I, O, 0 and 1, which are easy to confuse.
 */
export const defaultPalette: readonly BeadColor[] = [
  { id: 'white', hex: '#FAFAF7', symbol: 'A', provisional: true },
  { id: 'cream', hex: '#F6E3B4', symbol: 'B', provisional: true },
  { id: 'light_yellow', hex: '#FFF07A', symbol: 'C', provisional: true },
  { id: 'yellow', hex: '#FFD21F', symbol: 'D', provisional: true },
  { id: 'light_orange', hex: '#FFB04A', symbol: 'E', provisional: true },
  { id: 'orange', hex: '#FF7A1A', symbol: 'F', provisional: true },
  { id: 'dark_orange', hex: '#E2461B', symbol: 'G', provisional: true },
  { id: 'red', hex: '#D91E2A', symbol: 'H', provisional: true },
  { id: 'dark_red', hex: '#8E1426', symbol: 'J', provisional: true },
  { id: 'pink', hex: '#FF8FB1', symbol: 'K', provisional: true },
  { id: 'light_pink', hex: '#FFC9D9', symbol: 'L', provisional: true },
  { id: 'magenta', hex: '#E0338A', symbol: 'M', provisional: true },
  { id: 'purple', hex: '#7B3FB0', symbol: 'N', provisional: true },
  { id: 'lavender', hex: '#B79CE6', symbol: 'P', provisional: true },
  { id: 'dark_blue', hex: '#1E3A8A', symbol: 'Q', provisional: true },
  { id: 'blue', hex: '#2F6FE0', symbol: 'R', provisional: true },
  { id: 'light_blue', hex: '#7EC8F2', symbol: 'S', provisional: true },
  { id: 'turquoise', hex: '#1FBFB8', symbol: 'T', provisional: true },
  { id: 'dark_green', hex: '#1E7A3A', symbol: 'U', provisional: true },
  { id: 'green', hex: '#4CAF2E', symbol: 'V', provisional: true },
  { id: 'light_green', hex: '#A6D93B', symbol: 'W', provisional: true },
  { id: 'olive', hex: '#7D8B2A', symbol: 'X', provisional: true },
  { id: 'light_brown', hex: '#C08A55', symbol: 'Y', provisional: true },
  { id: 'brown', hex: '#6B3A1E', symbol: 'Z', provisional: true },
  { id: 'dark_brown', hex: '#3E2112', symbol: '2', provisional: true },
  { id: 'light_grey', hex: '#C9CCD1', symbol: '3', provisional: true },
  { id: 'grey', hex: '#8A8F98', symbol: '4', provisional: true },
  { id: 'black', hex: '#1C1C1E', symbol: '5', provisional: true },
  { id: 'gold', hex: '#D4A82A', symbol: '6', provisional: true },
  { id: 'silver', hex: '#B8BEC6', symbol: '7', provisional: true },
];
