import { Button, ColorInput, Group, Stack, TextInput } from "@mantine/core";
import { useState, type SubmitEvent } from "react";
import { useTranslation } from "react-i18next";
import { checkBeadDraft, type BeadDraft, type BeadDraftErrors } from "../domain/beadPalette";
import type { BeadColor } from "../domain/types";

interface BeadFormProps {
  initial: BeadDraft;
  /** Beads that must not share its symbol. */
  others: readonly BeadColor[];
  /** Restores or deletes the bead. */
  reset?: { label: string; onReset: () => void };
  onSave: (draft: BeadDraft) => void;
}

export function BeadForm({ initial, others, reset, onSave }: BeadFormProps) {
  const { t } = useTranslation();
  const [draft, setDraft] = useState(initial);
  const [errors, setErrors] = useState<BeadDraftErrors>({});
  const change = (field: keyof BeadDraft, value: string) => {
    setDraft((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  };
  const errorText = (field: keyof BeadDraftErrors) => {
    const error = errors[field];
    return error && t(`beadForm.errors.${error}`);
  };

  const submit = (event: SubmitEvent) => {
    event.preventDefault();
    const found = checkBeadDraft(draft, others);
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
          onChange={(event) => change("name", event.currentTarget.value)}
        />
        <ColorInput
          label={t("beadForm.color")}
          description={t("beadForm.colorHelp")}
          format="hex"
          // Below the field, the picker would cover the save button on phones
          popoverProps={{ position: "top-start" }}
          value={draft.hex}
          error={errorText("hex")}
          onChange={(hex) => change("hex", hex)}
        />
        <TextInput
          label={t("beadForm.symbol")}
          description={t("beadForm.symbolHelp")}
          value={draft.symbol}
          error={errorText("symbol")}
          onChange={(event) => change("symbol", event.currentTarget.value.trim())}
        />
        <Group justify="flex-end">
          {reset && (
            <Button variant="subtle" color="red" onClick={reset.onReset}>
              {reset.label}
            </Button>
          )}
          <Button type="submit">{t("common.save")}</Button>
        </Group>
      </Stack>
    </form>
  );
}
