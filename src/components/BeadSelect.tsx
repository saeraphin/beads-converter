import { Group, Select, Text } from "@mantine/core";
import { useTranslation } from "react-i18next";
import type { BeadColor } from "../domain/types";
import { beadName } from "../i18n";
import { BeadSwatch } from "./BeadSwatch";
import { HexCode } from "./HexCode";

/** Cannot be a bead id: those are names or random ids. */
const NO_BEAD = "";

interface BeadSelectProps {
  /** Beads to choose from, in display order. */
  beads: readonly BeadColor[];
  value: BeadColor | null;
  /** Read by screen readers: says which color the bead is for. */
  label: string;
  onChange: (beadId: string | null) => void;
}

export function BeadSelect({ beads, value, label, onChange }: BeadSelectProps) {
  const { t } = useTranslation();
  const beadById = new Map(beads.map((bead) => [bead.id, bead]));

  return (
    <Select
      label={t("colors.bead")}
      aria-label={label}
      // Under the name, as in the list
      inputWrapperOrder={["label", "input", "description"]}
      description={value && <HexCode hex={value.hex} />}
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
            <div>
              <Text size="sm">{option.label}</Text>
              {bead && <HexCode hex={bead.hex} />}
            </div>
          </Group>
        );
      }}
      onChange={(beadId) => onChange(beadId || null)}
    />
  );
}
