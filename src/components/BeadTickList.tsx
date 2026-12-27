import { Button, Checkbox, Group, Text } from "@mantine/core";
import { useTranslation } from "react-i18next";
import type { PaletteBead } from "../domain/beadPalette";
import { beadDescription } from "../i18n";
import { BeadIcon } from "./BeadIcon";
import { BeadLabel } from "./BeadLabel";
import { HexCode } from "./HexCode";
import { PlainList } from "./PlainList";

const COLUMNS = { base: 1, xs: 2, md: 3 };

interface BeadTickListProps {
  beads: readonly PaletteBead[];
  onTick: (ids: readonly string[], ticked: boolean) => void;
  onEdit: (bead: PaletteBead) => void;
}

/** Beads of the same shape and finish. */
export function BeadTickList({ beads, onTick, onEdit }: BeadTickListProps) {
  const { t } = useTranslation();
  return (
    <PlainList cols={COLUMNS}>
      {beads.map((bead) => (
        <Group key={bead.id} component="li" justify="space-between" wrap="nowrap" gap="xs">
          <Checkbox
            checked={bead.ticked}
            onChange={(event) => onTick([bead.id], event.currentTarget.checked)}
            label={
              <Group component="span" gap="sm" wrap="nowrap">
                <BeadIcon bead={bead} />
                <Text span size="sm" fw="medium">
                  <BeadLabel bead={bead} hideFinish />
                  {/* Hidden: the name is enough to tick a bead, and the form reads the code */}
                  <HexCode hex={bead.hex} hidden />
                </Text>
              </Group>
            }
          />
          <Button
            flex="none"
            size="compact-sm"
            variant="subtle"
            aria-label={t("colors.editBead", { bead: beadDescription(t, bead) })}
            onClick={() => onEdit(bead)}
          >
            {t("colors.edit")}
          </Button>
        </Group>
      ))}
    </PlainList>
  );
}
