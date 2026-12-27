import { Input, Slider, Stack, Switch, Text } from "@mantine/core";
import { useTranslation } from "react-i18next";

/** Beyond this perceived distance, clearly different colors would merge. */
const MAX_THRESHOLD = 0.2;
const THRESHOLD_STEP = 0.01;
const FULL_PERCENT = 100;
const toPercent = (threshold: number) => Math.round((threshold / MAX_THRESHOLD) * FULL_PERCENT);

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
      <Input.Wrapper label={t("adjust.mergeThreshold")} description={t("adjust.mergeHelp")}>
        <Slider
          mt="xs"
          value={mergeThreshold}
          max={MAX_THRESHOLD}
          step={THRESHOLD_STEP}
          label={toPercent}
          onChange={onMergeThreshold}
          thumbLabel={t("adjust.mergeThreshold")}
        />
      </Input.Wrapper>
      <Text size="sm">{t("adjust.colorCount", { count: colorCount })}</Text>
    </Stack>
  );
}
