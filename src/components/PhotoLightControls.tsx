import { Button, Stack } from "@mantine/core";
import { useTranslation } from "react-i18next";
import { isNeutral, MAX_LIGHT_CHANGE, NEUTRAL_LIGHT, type LightSettings } from "../domain/light";
import { LabeledSlider } from "./LabeledSlider";

const LIGHT_STEP = 0.05;
const SETTINGS = ["brightness", "contrast", "saturation"] as const;

interface PhotoLightControlsProps {
  light: LightSettings;
  onChange: (light: LightSettings) => void;
}

export function PhotoLightControls({ light, onChange }: PhotoLightControlsProps) {
  const { t } = useTranslation();
  return (
    <Stack align="stretch">
      {SETTINGS.map((setting) => (
        <LabeledSlider
          key={setting}
          label={t(`photo.${setting}`)}
          value={light[setting]}
          valueText={t("photo.change", { value: light[setting] })}
          min={-MAX_LIGHT_CHANGE}
          max={MAX_LIGHT_CHANGE}
          step={LIGHT_STEP}
          onChange={(value) => onChange({ ...light, [setting]: value })}
        />
      ))}
      <Button
        size="compact-sm"
        variant="default"
        disabled={isNeutral(light)}
        onClick={() => onChange(NEUTRAL_LIGHT)}
        me="auto"
      >
        {t("photo.resetLight")}
      </Button>
    </Stack>
  );
}
