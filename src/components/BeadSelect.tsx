import { Combobox, Group, Paper, Text, useCombobox } from "@mantine/core";
import { IconSelector } from "@tabler/icons-react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { groupBeads } from "../domain/beadPalette";
import type { BeadColor } from "../domain/types";
import { sizes } from "../theme/tokens";
import classes from "./BeadSelect.module.css";
import { BeadIcon } from "./BeadIcon";
import { BeadLabel } from "./BeadLabel";
import { HexCode } from "./HexCode";

/** Cannot be a bead id: those are references or random ids. */
const NO_BEAD = "";

interface BeadSelectProps {
  /** Beads to choose from, grouped by shape and otherwise in this order. */
  beads: readonly BeadColor[];
  value: BeadColor | null;
  /** Read by screen readers instead of the content. */
  label: string;
  /** What the button shows. */
  children: ReactNode;
  onChange: (beadId: string | null) => void;
}

/** A tile that opens the list of beads. */
export function BeadSelect({ beads, value, label, children, onChange }: BeadSelectProps) {
  const { t } = useTranslation();
  const list = useCombobox({
    onDropdownOpen: () => list.updateSelectedOptionIndex("active", { scrollIntoView: true }),
    onDropdownClose: () => list.resetSelectedOption(),
  });
  const selected = value?.id ?? NO_BEAD;

  return (
    <Combobox
      store={list}
      width="max-content"
      position="bottom-end"
      // A drawing has dozens of these lists, each with a hundred beads
      keepMounted={false}
      onOptionSubmit={(beadId) => {
        onChange(beadId || null);
        list.closeDropdown();
      }}
    >
      <Combobox.Target targetType="button">
        <Paper
          component="button"
          type="button"
          // Names and codes need the room on the narrowest phones
          p="calc(var(--mantine-spacing-xs) / 2)"
          shadow="none"
          className={classes.tile}
          aria-label={label}
          onClick={() => list.toggleDropdown()}
        >
          {children}
          <IconSelector size={sizes.inlineIcon} className={classes.arrows} aria-hidden />
        </Paper>
      </Combobox.Target>
      <Combobox.Dropdown>
        <Combobox.Options mah={sizes.optionList} className={classes.options}>
          {/* First: it would be hard to find after so many beads */}
          <Combobox.Option value={NO_BEAD} active={selected === NO_BEAD}>
            <Text size="sm">{t("colors.noBead")}</Text>
          </Combobox.Option>
          {groupBeads(beads).map((group) => (
            <Combobox.Group key={group.shape} label={t(`beadShapes.${group.shape}`)}>
              {group.beads.map((bead) => (
                <Combobox.Option key={bead.id} value={bead.id} active={bead.id === selected}>
                  <Group gap="sm" wrap="nowrap">
                    <BeadIcon bead={bead} size="sm" />
                    <div>
                      <Text size="sm">
                        <BeadLabel bead={bead} />
                      </Text>
                      <HexCode hex={bead.hex} />
                    </div>
                  </Group>
                </Combobox.Option>
              ))}
            </Combobox.Group>
          ))}
        </Combobox.Options>
      </Combobox.Dropdown>
    </Combobox>
  );
}
