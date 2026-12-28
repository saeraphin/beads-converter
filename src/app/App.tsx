import { MantineProvider } from "@mantine/core";
import { RouterProvider } from "react-router/dom";
import i18next from "../i18n";
import { useCreationsStore } from "../store/creationsStore";
import { useLanguageStore } from "../store/languageStore";
import { cssVariablesResolver } from "../theme/cssVariables";
import { theme } from "../theme/theme";
import { router } from "./routes";

void useCreationsStore.getState().load();

void i18next.changeLanguage(useLanguageStore.getState().language);
useLanguageStore.subscribe(({ language }) => void i18next.changeLanguage(language));

export function App() {
  return (
    <MantineProvider
      theme={theme}
      cssVariablesResolver={cssVariablesResolver}
      defaultColorScheme="auto"
    >
      <RouterProvider router={router} />
    </MantineProvider>
  );
}
