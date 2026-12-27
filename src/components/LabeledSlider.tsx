import { Group, Slider, Stack, Text } from "@mantine/core";
import type { ReactNode } from "react";

interface LabeledSliderProps {
  label: string;
  description?: string;
  value: number;
  /** The value as read by the user, shown next to the label. */
  valueText: string;
  min?: number;
  max: number;
  step: number;
  onChange: (value: number) => void;
  /** Buttons shown before and after the slider. */
  before?: ReactNode;
  after?: ReactNode;
}

/** Slider with its value always visible, not only while it moves. */
export function LabeledSlider({
  label,
  description,
  value,
  valueText,
  min = 0,
  max,
  step,
  onChange,
  before,
  after,
}: LabeledSliderProps) {
  return (
    <Stack gap="xs">
      <div>
        <Group justify="space-between" wrap="nowrap" gap="sm">
          <Text size="sm" fw="medium">
            {label}
          </Text>
          <Text size="sm" c="dimmed">
            {valueText}
          </Text>
        </Group>
        {description && (
          <Text size="xs" c="dimmed">
            {description}
          </Text>
        )}
      </div>
      <Group wrap="nowrap" gap="sm">
        {before}
        <Slider
          flex="auto"
          value={value}
          min={min}
          max={max}
          step={step}
          label={null}
          onChange={onChange}
          thumbLabel={label}
          thumbValueText={valueText}
        />
        {after}
      </Group>
    </Stack>
  );
}
