import { MAX_CHANNEL, parseHex, toHex, toLuma } from "./color";

/** Each value goes from -1 to 1; 0 changes nothing. */
export interface LightSettings {
  brightness: number;
  contrast: number;
  saturation: number;
}

export const NEUTRAL_LIGHT: LightSettings = { brightness: 0, contrast: 0, saturation: 0 };
export const MAX_LIGHT_CHANGE = 1;

export const isNeutral = ({ brightness, contrast, saturation }: LightSettings): boolean =>
  brightness === 0 && contrast === 0 && saturation === 0;

/** Brightness bends the tones, so that black stays black and white stays white. */
export function adjustLight(hex: string, light: LightSettings): string {
  if (isNeutral(light)) return hex;
  const { red, green, blue } = parseHex(hex);
  const adjustTone = (channel: number) => {
    const bright = (channel / MAX_CHANNEL) ** (2 ** -light.brightness);
    return limit((bright - 1 / 2) * (1 + light.contrast) + 1 / 2);
  };
  const toned = { red: adjustTone(red), green: adjustTone(green), blue: adjustTone(blue) };
  const gray = toLuma(toned);
  const adjustSaturation = (tone: number) =>
    Math.round(limit(gray + (tone - gray) * (1 + light.saturation)) * MAX_CHANNEL);
  return toHex({
    red: adjustSaturation(toned.red),
    green: adjustSaturation(toned.green),
    blue: adjustSaturation(toned.blue),
  });
}

function limit(tone: number): number {
  return Math.min(Math.max(tone, 0), 1);
}
