import { Group, NumberInput, Stack, Switch, Text } from "@mantine/core";
import { useTranslation } from "react-i18next";
import { MAX_BOARDS_PER_SIDE, MIN_BOARDS_PER_SIDE, type BoardCount } from "../domain/placement";

const AXES = ["boardsX", "boardsY"] as const;

interface BoardCountControlsProps {
  /** Boards in use. */
  current: BoardCount;
  automatic: boolean;
  /** null = as many as needed. */
  onChange: (boards: BoardCount | null) => void;
}

export function BoardCountControls({ current, automatic, onChange }: BoardCountControlsProps) {
  const { t } = useTranslation();
  const { boardsX, boardsY } = current;
  return (
    <Stack>
      <Switch
        label={t("adjust.autoBoards")}
        checked={automatic}
        onChange={(event) => onChange(event.currentTarget.checked ? null : { boardsX, boardsY })}
      />
      {automatic ? (
        <Text size="sm">
          {t("adjust.boardCount", { count: boardsX * boardsY, x: boardsX, y: boardsY })}
        </Text>
      ) : (
        <Group grow>
          {AXES.map((axis) => (
            <NumberInput
              key={axis}
              label={t(`adjust.${axis}`)}
              value={current[axis]}
              min={MIN_BOARDS_PER_SIDE}
              max={MAX_BOARDS_PER_SIDE}
              clampBehavior="strict"
              allowDecimal={false}
              onChange={(value) => {
                if (typeof value === "number" && value >= MIN_BOARDS_PER_SIDE) {
                  onChange({ boardsX, boardsY, [axis]: value });
                }
              }}
            />
          ))}
        </Group>
      )}
    </Stack>
  );
}
