import { Button, Group, NumberInput, Stack, Text } from "@mantine/core";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { RULER_LENGTH_MM } from "../data/paper";

const STEP_MM = 0.5;

interface ScaleCorrectionProps {
  correction: number;
  /** False when the length is refused. */
  onMeasure: (measuredMm: number) => boolean;
  onReset: () => void;
}

/** Corrects the scale from the ruler of a printed page. */
export function ScaleCorrection({ correction, onMeasure, onReset }: ScaleCorrectionProps) {
  const { t } = useTranslation();
  const [measured, setMeasured] = useState<number | string>(RULER_LENGTH_MM);
  const [refused, setRefused] = useState(false);

  const apply = () => {
    const accepted = onMeasure(Number(measured));
    setRefused(!accepted);
    // The next print should measure exactly this
    if (accepted) setMeasured(RULER_LENGTH_MM);
  };

  return (
    <Stack align="flex-start">
      <NumberInput
        label={t("print.measured")}
        description={t("print.measuredHelp", { length: RULER_LENGTH_MM })}
        error={refused && t("print.measuredRefused")}
        value={measured}
        step={STEP_MM}
        min={0}
        onChange={(value) => {
          setMeasured(value);
          setRefused(false);
        }}
      />
      <Group>
        <Button
          variant="default"
          disabled={measured === "" || Number(measured) === RULER_LENGTH_MM}
          onClick={apply}
        >
          {t("print.correct")}
        </Button>
        {correction !== 1 && (
          <>
            <Text size="sm">{t("print.correction", { correction })}</Text>
            <Button variant="subtle" onClick={onReset}>
              {t("print.resetCorrection")}
            </Button>
          </>
        )}
      </Group>
    </Stack>
  );
}
