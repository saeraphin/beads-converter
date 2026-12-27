import { Stack, Switch } from "@mantine/core";
import { useTranslation } from "react-i18next";
import { MAX_PHOTO_COLORS, MIN_PHOTO_COLORS, type PhotoSettings } from "../domain/photo";
import { LabeledSlider } from "./LabeledSlider";

const COLOR_STEP = 1;

type ColorSettings = Required<
  Pick<PhotoSettings, "maxColors" | "removeBackground" | "sharpOutlines" | "mergeIsolated">
>;

interface PhotoColorControlsProps extends ColorSettings {
  /** False when the image is already transparent around the subject. */
  hasBackground: boolean;
  onChange: (changes: Partial<ColorSettings>) => void;
}

export function PhotoColorControls({
  maxColors,
  removeBackground,
  sharpOutlines,
  mergeIsolated,
  hasBackground,
  onChange,
}: PhotoColorControlsProps) {
  const { t } = useTranslation();
  return (
    <Stack>
      <LabeledSlider
        label={t("photo.maxColors")}
        description={t("photo.maxColorsHelp")}
        value={maxColors}
        valueText={t("photo.number", { value: maxColors })}
        min={MIN_PHOTO_COLORS}
        max={MAX_PHOTO_COLORS}
        step={COLOR_STEP}
        onChange={(value) => onChange({ maxColors: value })}
      />
      <Switch
        label={t("photo.sharpOutlines")}
        description={t("photo.sharpOutlinesHelp")}
        checked={sharpOutlines}
        onChange={(event) => onChange({ sharpOutlines: event.currentTarget.checked })}
      />
      <Switch
        label={t("photo.mergeIsolated")}
        description={t("photo.mergeIsolatedHelp")}
        checked={mergeIsolated}
        onChange={(event) => onChange({ mergeIsolated: event.currentTarget.checked })}
      />
      {hasBackground && (
        <Switch
          label={t("adjust.removeBackground")}
          description={t("photo.backgroundHelp")}
          checked={removeBackground}
          onChange={(event) => onChange({ removeBackground: event.currentTarget.checked })}
        />
      )}
    </Stack>
  );
}
