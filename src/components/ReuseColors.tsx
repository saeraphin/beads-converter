import { Select } from "@mantine/core";
import { useTranslation } from "react-i18next";
import type { Creation } from "../domain/creation";
import { reusableChoices } from "../domain/pattern";
import type { Pattern } from "../domain/types";

interface ReuseColorsProps {
  pattern: Pattern;
  /** Other saved creations. */
  creations: readonly Creation[];
  onReuse: (creation: Creation) => void;
}

/** Copies bead choices from another creation, for a series with the same colors. */
export function ReuseColors({ pattern, creations, onReuse }: ReuseColorsProps) {
  const { t } = useTranslation();
  const options = creations.flatMap((creation) => {
    const count = Object.keys(reusableChoices(pattern, creation.pattern)).length;
    if (count === 0) return [];
    const name = creation.name || t("creations.untitled");
    return [{ value: creation.id, label: t("colors.reuseOption", { name, count }) }];
  });
  if (options.length === 0) return null;

  return (
    <Select
      label={t("colors.reuse")}
      description={t("colors.reuseHelp")}
      placeholder={t("colors.reusePlaceholder")}
      data={options}
      value={null}
      onChange={(id) => {
        const creation = creations.find((other) => other.id === id);
        if (creation) onReuse(creation);
      }}
    />
  );
}
