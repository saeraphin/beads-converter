import { Stack, Switch, Text } from "@mantine/core";
import { useTranslation } from "react-i18next";
import type { BoardCount } from "../domain/placement";
import { BoardCountInputs } from "./BoardCountInputs";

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
        <BoardCountInputs value={current} onChange={onChange} />
      )}
    </Stack>
  );
}
