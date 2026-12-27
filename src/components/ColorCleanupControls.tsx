import { Stack, Switch, Text } from "@mantine/core";
import { useTranslation } from "react-i18next";
import { LabeledSlider } from "./LabeledSlider";

/** Beyond this perceived distance, clearly different colors would merge. */
const MAX_THRESHOLD = 0.2;
const THRESHOLD_STEP = 0.01;

interface ColorCleanupControlsProps {
  removeBackground: boolean;
  mergeThreshold: number;
  colorCount: number;
  onRemoveBackground: (removeBackground: boolean) => void;
  onMergeThreshold: (threshold: number) => void;
}

export function ColorCleanupControls({
  removeBackground,
  mergeThreshold,
  colorCount,
  onRemoveBackground,
  onMergeThreshold,
}: ColorCleanupControlsProps) {
  const { t } = useTranslation();
  return (
    <Stack>
      <Switch
        label={t("adjust.removeBackground")}
        checked={removeBackground}
        onChange={(event) => onRemoveBackground(event.currentTarget.checked)}
      />
      <LabeledSlider
        label={t("adjust.mergeThreshold")}
        description={t("adjust.mergeHelp")}
        value={mergeThreshold}
        valueText={t("adjust.percent", { value: mergeThreshold / MAX_THRESHOLD })}
        max={MAX_THRESHOLD}
        step={THRESHOLD_STEP}
        onChange={onMergeThreshold}
      />
      <Text size="sm">{t("adjust.colorCount", { count: colorCount })}</Text>
    </Stack>
  );
}
