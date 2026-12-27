import { NativeSelect } from "@mantine/core";
import { IconLanguage } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import { isLanguage, LANGUAGES, type Language } from "../domain/languages";
import { languageNames } from "../i18n";
import { sizes } from "../theme/tokens";

interface LanguageSelectProps {
  value: Language;
  onChange: (language: Language) => void;
}

/** Each language is written in itself, to be found from any other one. */
export function LanguageSelect({ value, onChange }: LanguageSelectProps) {
  const { t } = useTranslation();
  return (
    <NativeSelect
      aria-label={t("home.language")}
      leftSection={<IconLanguage size={sizes.navIcon} aria-hidden />}
      data={LANGUAGES.map((language) => ({ value: language, label: languageNames[language] }))}
      value={value}
      onChange={({ currentTarget }) => {
        if (isLanguage(currentTarget.value)) onChange(currentTarget.value);
      }}
    />
  );
}
