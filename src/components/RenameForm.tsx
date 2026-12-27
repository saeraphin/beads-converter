import { Button, Group, Stack, TextInput } from "@mantine/core";
import { useState, type SubmitEvent } from "react";
import { useTranslation } from "react-i18next";

interface RenameFormProps {
  name: string;
  onSave: (name: string) => void;
}

export function RenameForm({ name, onSave }: RenameFormProps) {
  const { t } = useTranslation();
  const [draft, setDraft] = useState(name);
  const submit = (event: SubmitEvent) => {
    event.preventDefault();
    if (draft.trim()) onSave(draft.trim());
  };

  return (
    <form onSubmit={submit}>
      <Stack>
        <TextInput
          label={t("creations.name")}
          value={draft}
          onChange={(event) => setDraft(event.currentTarget.value)}
          data-autofocus
        />
        <Group justify="flex-end">
          <Button type="submit" disabled={!draft.trim()}>
            {t("common.save")}
          </Button>
        </Group>
      </Stack>
    </form>
  );
}
