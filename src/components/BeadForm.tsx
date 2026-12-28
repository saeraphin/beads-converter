import {
  Anchor,
  Button,
  ColorInput,
  Group,
  NativeSelect,
  Stack,
  Text,
  TextInput,
} from "@mantine/core";
import { useState, type SubmitEvent } from "react";
import { useTranslation } from "react-i18next";
import { checkBeadDraft, type BeadDraft, type BeadDraftErrors } from "../domain/beadPalette";
import { BEAD_FINISHES, BEAD_SHAPES } from "../domain/types";

interface BeadFormProps {
  initial: BeadDraft;
  /** Beads of the maker have a known shape and finish. */
  hasFixedType?: boolean;
  /** Restores or deletes the bead. */
  reset?: { label: string; onReset: () => void };
  /** Page to suggest this color for the default list. */
  correctionUrl?: (hex: string) => string;
  onSave: (draft: BeadDraft) => void;
}

export function BeadForm({ initial, hasFixedType, reset, correctionUrl, onSave }: BeadFormProps) {
  const { t } = useTranslation();
  const [draft, setDraft] = useState(initial);
  const [errors, setErrors] = useState<BeadDraftErrors>({});
  const change = (changes: Partial<BeadDraft>) => {
    setDraft((current) => ({ ...current, ...changes }));
    const corrected = Object.keys(changes).map((field) => [field, undefined]);
    setErrors((current) => ({ ...current, ...Object.fromEntries(corrected) }));
  };
  const errorText = (field: keyof BeadDraftErrors) => {
    const error = errors[field];
    return error && t(`beadForm.errors.${error}`);
  };

  const submit = (event: SubmitEvent) => {
    event.preventDefault();
    const found = checkBeadDraft(draft);
    setErrors(found);
    if (Object.keys(found).length === 0) onSave({ ...draft, name: draft.name?.trim() });
  };

  return (
    <form onSubmit={submit} noValidate>
      <Stack>
        <TextInput
          label={t("beadForm.name")}
          value={draft.name ?? ""}
          error={errorText("name")}
          onChange={(event) => change({ name: event.currentTarget.value })}
        />
        <ColorInput
          label={t("beadForm.color")}
          description={t("beadForm.colorHelp")}
          format="hex"
          // Below the field, the picker would cover the save button on phones
          popoverProps={{ position: "top-start" }}
          value={draft.hex}
          error={errorText("hex")}
          onChange={(hex) => change({ hex })}
        />
        {!hasFixedType && (
          <>
            <NativeSelect
              label={t("beadForm.shape")}
              value={draft.shape}
              data={BEAD_SHAPES.map((value) => ({ value, label: t(`beadShapes.${value}`) }))}
              onChange={({ currentTarget }) =>
                change({ shape: BEAD_SHAPES[currentTarget.selectedIndex] })
              }
            />
            <NativeSelect
              label={t("beadForm.finish")}
              value={draft.finish}
              data={BEAD_FINISHES.map((value) => ({ value, label: t(`beadFinishes.${value}`) }))}
              onChange={({ currentTarget }) =>
                change({ finish: BEAD_FINISHES[currentTarget.selectedIndex] })
              }
            />
          </>
        )}
        {correctionUrl && (
          <Text size="sm" c="dimmed">
            <Anchor href={correctionUrl(draft.hex)} target="_blank" rel="noreferrer" inherit>
              {t("beadForm.suggest")}
            </Anchor>
            <br />
            {t("beadForm.suggestHelp")}
          </Text>
        )}
        <Group justify="flex-end">
          {reset && (
            <Button variant="subtle" color="red" c="red" onClick={reset.onReset}>
              {reset.label}
            </Button>
          )}
          <Button type="submit">{t("common.save")}</Button>
        </Group>
      </Stack>
    </form>
  );
}
