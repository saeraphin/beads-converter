import { Button, Group, Input } from "@mantine/core";
import { useTranslation } from "react-i18next";

export interface Shift {
  shiftColumns: number;
  shiftRows: number;
}

const MOVES = [
  { key: "moveLeft", symbol: "←", columns: -1, rows: 0 },
  { key: "moveRight", symbol: "→", columns: 1, rows: 0 },
  { key: "moveUp", symbol: "↑", columns: 0, rows: -1 },
  { key: "moveDown", symbol: "↓", columns: 0, rows: 1 },
] as const;

interface MoveControlsProps {
  shift: Shift;
  onChange: (shift: Shift) => void;
}

/** Moves the drawing on the board, one bead at a time. */
export function MoveControls({ shift, onChange }: MoveControlsProps) {
  const { t } = useTranslation();
  const { shiftColumns, shiftRows } = shift;
  return (
    <Input.Wrapper label={t("adjust.move")} labelElement="div">
      <Group gap="xs">
        {MOVES.map(({ key, symbol, columns, rows }) => (
          <Button
            key={key}
            variant="default"
            aria-label={t(`adjust.${key}`)}
            onClick={() =>
              onChange({ shiftColumns: shiftColumns + columns, shiftRows: shiftRows + rows })
            }
          >
            {symbol}
          </Button>
        ))}
        <Button
          variant="subtle"
          disabled={shiftColumns === 0 && shiftRows === 0}
          onClick={() => onChange({ shiftColumns: 0, shiftRows: 0 })}
        >
          {t("adjust.center")}
        </Button>
      </Group>
    </Input.Wrapper>
  );
}
