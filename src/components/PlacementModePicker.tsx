import { Group, Radio, SimpleGrid, Stack, Text } from "@mantine/core";
import { useTranslation } from "react-i18next";
import type { Conversion } from "../domain/conversion";
import type { PlacementMode } from "../domain/placement";
import { PatternBoard } from "./PatternBoard";

const MODES: readonly PlacementMode[] = ["pixels", "proportions"];
const COLUMNS = { base: 1, sm: 2 };

interface PlacementModePickerProps {
  value: PlacementMode;
  conversions: Record<PlacementMode, Conversion>;
  onChange: (mode: PlacementMode) => void;
}

/** Both placement modes side by side, each with its result. */
export function PlacementModePicker({ value, conversions, onChange }: PlacementModePickerProps) {
  const { t } = useTranslation();
  return (
    <Radio.Group
      value={value}
      onChange={(mode) => onChange(mode as PlacementMode)}
      aria-label={t("adjust.mode")}
    >
      <SimpleGrid cols={COLUMNS}>
        {MODES.map((mode) => (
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
              <PatternBoard pattern={conversions[mode].pattern} />
            </Stack>
          </Radio.Card>
        ))}
      </SimpleGrid>
    </Radio.Group>
  );
}
