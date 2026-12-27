import { useTranslation } from "react-i18next";
import { colorSurvey } from "../data/colorSurvey";
import { createColorNamer } from "../domain/colorNaming";
import { colorName } from "../i18n";

const nameColor = createColorNamer(colorSurvey);

/** Gives the everyday name of any #rrggbb color. */
export function useColorName(): (hex: string) => string {
  const { t } = useTranslation();
  return (hex) => colorName(t, nameColor(hex));
}
