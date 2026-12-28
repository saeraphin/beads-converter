import { Accordion, Button, Group, Modal, Stack } from "@mantine/core";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { beadCorrectionUrl } from "../data/feedback";
import { groupBeads, type BeadDraft, type PaletteBead } from "../domain/beadPalette";
import { beadColorName } from "../i18n";
import { BeadForm } from "./BeadForm";
import { BeadIcon } from "./BeadIcon";
import { BeadTickList } from "./BeadTickList";
import { TickGroup } from "./TickGroup";

const NEW_BEAD: BeadDraft = { name: "", hex: "", shape: "round", finish: "opaque" };

const draftOf = ({ hex, shape, finish }: PaletteBead): BeadDraft => ({ hex, shape, finish });

interface BeadPaletteEditorProps {
  palette: readonly PaletteBead[];
  onTick: (ids: readonly string[], ticked: boolean) => void;
  onAdd: (draft: BeadDraft) => void;
  onEdit: (id: string, draft: BeadDraft) => void;
  /** Restores a default bead, or deletes an added one. */
  onReset: (id: string) => void;
}

/** The beads the user owns, by shape then finish: tick, edit and add. */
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

  return (
    <Stack>
      <Group justify="space-between">
        <TickGroup name={t("colors.allBeads")} beads={palette} onTick={onTick} />
        <Button size="compact-md" variant="light" onClick={() => setEdited("new")}>
          {t("colors.add")}
        </Button>
      </Group>

      <Accordion multiple>
        {groupBeads(palette).map(({ shape, beads, finishes }) => {
          const shapeName = t(`beadShapes.${shape}`);
          return (
            <Accordion.Item key={shape} value={shape}>
              <Group wrap="nowrap" py="xs">
                <TickGroup
                  name={shapeName}
                  icon={<BeadIcon bead={beads[0]!} size="sm" />}
                  beads={beads}
                  onTick={onTick}
                />
                <Accordion.Control
                  flex="auto"
                  w="auto"
                  aria-label={t("colors.showBeads", { shape: shapeName })}
                />
              </Group>
              <Accordion.Panel>
                <Stack>
                  {finishes.map((group) => {
                    const finishName = t(`beadFinishes.${group.finish}`);
                    return (
                      <Stack key={group.finish} gap="xs">
                        <TickGroup
                          name={finishName}
                          label={`${finishName}, ${shapeName}`}
                          beads={group.beads}
                          onTick={onTick}
                        />
                        <BeadTickList beads={group.beads} onTick={onTick} onEdit={setEdited} />
                      </Stack>
                    );
                  })}
                </Stack>
              </Accordion.Panel>
            </Accordion.Item>
          );
        })}
      </Accordion>

      <Modal
        opened={edited !== null}
        onClose={close}
        title={edited === "new" ? t("beadForm.addTitle") : t("beadForm.editTitle")}
        closeButtonProps={{ "aria-label": t("common.close") }}
      >
        {edited === "new" && (
          <BeadForm
            initial={NEW_BEAD}
            onSave={(draft) => {
              onAdd(draft);
              close();
            }}
          />
        )}
        {edited && edited !== "new" && (
          <BeadForm
            initial={{ ...draftOf(edited), name: beadColorName(t, edited) }}
            hasFixedType={edited.origin !== "added"}
            correctionUrl={
              edited.origin === "added" ? undefined : (hex) => beadCorrectionUrl(edited.id, hex)
            }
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
              const translated = !edited.name && name === beadColorName(t, edited);
              onEdit(edited.id, translated ? rest : draft);
              close();
            }}
          />
        )}
      </Modal>
    </Stack>
  );
}
