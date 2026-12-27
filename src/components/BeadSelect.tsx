import { Group, Select, Text } from "@mantine/core";
import { useTranslation } from "react-i18next";
import type { BeadColor } from "../domain/types";
import { beadName } from "../i18n";
import { BeadSwatch } from "./BeadSwatch";

/** Cannot be a bead id: those are names or random ids. */
const NO_BEAD = "";

interface BeadSelectProps {
  /** Beads to choose from, in display order. */
  beads: readonly BeadColor[];
  value: BeadColor | null;
  label: string;
  onChange: (beadId: string | null) => void;
}

export function BeadSelect({ beads, value, label, onChange }: BeadSelectProps) {
  const { t } = useTranslation();
  const beadById = new Map(beads.map((bead) => [bead.id, bead]));

  return (
    <Select
      label={label}
      value={value?.id ?? NO_BEAD}
      allowDeselect={false}
      leftSection={value && <BeadSwatch color={value} size="sm" />}
      data={[
        ...beads.map((bead) => ({ value: bead.id, label: beadName(t, bead) })),
        { value: NO_BEAD, label: t("colors.noBead") },
      ]}
      renderOption={({ option }) => {
        const bead = beadById.get(option.value);
        return (
          <Group gap="sm" wrap="nowrap">
            {bead && <BeadSwatch color={bead} size="sm" />}
            <Text size="sm">{option.label}</Text>
          </Group>
        );
      }}
      onChange={(beadId) => onChange(beadId || null)}
    />
  );
}
