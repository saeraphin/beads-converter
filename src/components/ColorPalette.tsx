import { Select, Stack } from "@mantine/core";
import { useTranslation } from "react-i18next";
import { PALETTE_IDS, type PaletteId } from "../data/drawingPalettes";
import { ColorSwatches } from "./ColorSwatches";
import { OtherColorInput } from "./OtherColorInput";

export interface ColorPaletteProps {
  /** #rrggbb colors of each palette, in display order. */
  palettes: Record<PaletteId, readonly string[]>;
  paletteId: PaletteId;
  color: string;
  onPalette: (paletteId: PaletteId) => void;
  onColor: (color: string) => void;
  /** Called when a color of the palette is chosen, not while mixing another one. */
  onChosen?: () => void;
}

/** Color to draw with, from a palette or a free choice. */
export function ColorPalette({
  palettes,
  paletteId,
  color,
  onPalette,
  onColor,
  onChosen,
}: ColorPaletteProps) {
  const { t } = useTranslation();
  return (
    <Stack>
      <Select
        label={t("draw.palette")}
        allowDeselect={false}
        // Stays inside the menu on phones, which would close otherwise
        comboboxProps={{ withinPortal: false }}
        value={paletteId}
        onChange={(value) => value && onPalette(value)}
        data={PALETTE_IDS.map((value) => ({ value, label: t(`draw.palettes.${value}`) }))}
      />
      <ColorSwatches
        colors={palettes[paletteId]}
        selected={color}
        emptyText={t(paletteId === "beads" ? "draw.empty.beads" : "draw.empty.drawing")}
        onSelect={(chosen) => {
          onColor(chosen);
          onChosen?.();
        }}
      />
      <OtherColorInput color={color} onColor={onColor} />
    </Stack>
  );
}
