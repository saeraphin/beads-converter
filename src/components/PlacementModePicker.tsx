import { Group, Radio, SimpleGrid, Stack, Text } from "@mantine/core";
import { useDeferredValue } from "react";
import { useTranslation } from "react-i18next";
import type { Conversion } from "../domain/conversion";
import { PLACEMENT_MODES, type PlacementMode } from "../domain/placement";
import { PatternBoard } from "./PatternBoard";

const COLUMNS = { base: 1, sm: PLACEMENT_MODES.length };

interface PlacementModePickerProps {
  value: PlacementMode;
  conversions: Record<PlacementMode, Conversion>;
  onChange: (mode: PlacementMode) => void;
}

/** All placement modes side by side, each with its result. */
export function PlacementModePicker({ value, conversions, onChange }: PlacementModePickerProps) {
  const { t } = useTranslation();
  // Drawing many boards is slow: a slider being moved comes first
  const previews = useDeferredValue(conversions);
  return (
    <Radio.Group
      value={value}
      onChange={(mode) => onChange(mode as PlacementMode)}
      aria-label={t("adjust.mode")}
    >
      <SimpleGrid cols={COLUMNS}>
        {PLACEMENT_MODES.map((mode) => (
          <Radio.Card key={mode} value={mode} p="md">
            <Stack h="100%">
              <Group wrap="nowrap" align="flex-start">
                <Radio.Indicator />
                <div>
                  <Text fw="bold">{t(`adjust.modes.${mode}.title`)}</Text>
                  <Text size="sm" c="dimmed">
                    {t(`adjust.modes.${mode}.text`)}
                  </Text>
                </div>
              </Group>
              <PatternBoard pattern={previews[mode].pattern} />
            </Stack>
          </Radio.Card>
        ))}
      </SimpleGrid>
    </Radio.Group>
  );
}
