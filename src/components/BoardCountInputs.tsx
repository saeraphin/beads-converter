import { Group, NumberInput } from "@mantine/core";
import { useTranslation } from "react-i18next";
import { MAX_BOARDS_PER_SIDE, MIN_BOARDS_PER_SIDE, type BoardCount } from "../domain/placement";

const AXES = ["boardsX", "boardsY"] as const;

interface BoardCountInputsProps {
  value: BoardCount;
  onChange: (boards: BoardCount) => void;
}

/** Number of boards across and down. */
export function BoardCountInputs({ value, onChange }: BoardCountInputsProps) {
  const { t } = useTranslation();
  const { boardsX, boardsY } = value;
  return (
    <Group grow align="end">
      {AXES.map((axis) => (
        <NumberInput
          key={axis}
          label={t(`adjust.${axis}`)}
          description={t("adjust.boardRange", {
            min: MIN_BOARDS_PER_SIDE,
            max: MAX_BOARDS_PER_SIDE,
          })}
          value={value[axis]}
          min={MIN_BOARDS_PER_SIDE}
          max={MAX_BOARDS_PER_SIDE}
          clampBehavior="strict"
          allowDecimal={false}
          onChange={(count) => {
            if (typeof count === "number" && count >= MIN_BOARDS_PER_SIDE) {
              onChange({ boardsX, boardsY, [axis]: count });
            }
          }}
        />
      ))}
    </Group>
  );
}
