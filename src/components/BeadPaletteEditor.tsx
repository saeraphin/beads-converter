import { Button, Checkbox, Group, Modal, Stack, Text } from "@mantine/core";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { nextSymbol, type BeadDraft, type PaletteBead } from "../domain/beadPalette";
import { beadName } from "../i18n";
import { BeadForm } from "./BeadForm";
import { BeadSwatch } from "./BeadSwatch";
import { HexCode } from "./HexCode";
import { PlainList } from "./PlainList";

const COLUMNS = { base: 1, xs: 2, md: 3 };

interface BeadPaletteEditorProps {
  palette: readonly PaletteBead[];
  onTick: (ids: readonly string[], ticked: boolean) => void;
  onAdd: (draft: BeadDraft) => void;
  onEdit: (id: string, draft: BeadDraft) => void;
  /** Restores a default bead, or deletes an added one. */
  onReset: (id: string) => void;
}

/** The beads the user owns: tick, edit and add. */
export function BeadPaletteEditor({
  palette,
  onTick,
  onAdd,
  onEdit,
  onReset,
}: BeadPaletteEditorProps) {
  const { t } = useTranslation();
  const [edited, setEdited] = useState<PaletteBead | "new" | null>(null);
  const close = () => setEdited(null);
  const allIds = palette.map(({ id }) => id);
  const tickedCount = palette.filter(({ ticked }) => ticked).length;

  return (
    <Stack>
      <Group>
        <Text>{t("colors.tickedCount", { count: tickedCount, total: palette.length })}</Text>
        <Button size="compact-md" variant="subtle" onClick={() => onTick(allIds, true)}>
          {t("colors.tickAll")}
        </Button>
        <Button size="compact-md" variant="subtle" onClick={() => onTick(allIds, false)}>
          {t("colors.untickAll")}
        </Button>
        <Button size="compact-md" variant="light" onClick={() => setEdited("new")}>
          {t("colors.add")}
        </Button>
      </Group>

      <PlainList cols={COLUMNS}>
        {palette.map((bead) => (
          <Group key={bead.id} component="li" justify="space-between" wrap="nowrap" gap="xs">
            <Checkbox
              checked={bead.ticked}
              onChange={(event) => onTick([bead.id], event.currentTarget.checked)}
              label={
                <Group component="span" gap="sm" wrap="nowrap">
                  <BeadSwatch color={bead} />
                  <Text span size="sm" fw="medium">
                    {beadName(t, bead)}
                    {/* Hidden: the name is enough to tick a bead, and the form reads the code */}
                    <HexCode hex={bead.hex} hidden />
                  </Text>
                </Group>
              }
            />
            <Button
              size="compact-sm"
              variant="subtle"
              aria-label={t("colors.editBead", { bead: beadName(t, bead) })}
              onClick={() => setEdited(bead)}
            >
              {t("colors.edit")}
            </Button>
          </Group>
        ))}
      </PlainList>

      <Modal
        opened={edited !== null}
        onClose={close}
        title={edited === "new" ? t("beadForm.addTitle") : t("beadForm.editTitle")}
        closeButtonProps={{ "aria-label": t("common.close") }}
      >
        {edited === "new" && (
          <BeadForm
            initial={{ name: "", hex: "", symbol: nextSymbol(palette) }}
            others={palette}
            onSave={(draft) => {
              onAdd(draft);
              close();
            }}
          />
        )}
        {edited && edited !== "new" && (
          <BeadForm
            initial={{ name: beadName(t, edited), hex: edited.hex, symbol: edited.symbol }}
            others={palette.filter(({ id }) => id !== edited.id)}
            reset={
              edited.origin === "default"
                ? undefined
                : {
                    label: t(edited.origin === "added" ? "beadForm.delete" : "beadForm.restore"),
                    onReset: () => {
                      onReset(edited.id);
                      close();
                    },
                  }
            }
            onSave={(draft) => {
              // An unchanged default name keeps following the interface language
              const { name, ...rest } = draft;
              const translated = !edited.name && name === beadName(t, edited);
              onEdit(edited.id, translated ? rest : draft);
              close();
            }}
          />
        )}
      </Modal>
    </Stack>
  );
}
