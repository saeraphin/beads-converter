import { MantineProvider } from "@mantine/core";
import { RouterProvider } from "react-router/dom";
import { UpdatePrompt } from "../components/UpdatePrompt";
import { useCreationsStore } from "../store/creationsStore";
import { theme } from "../theme/theme";
import { router } from "./routes";

const { load, flush } = useCreationsStore.getState();
void load();

export function App() {
  const saveStatus = useCreationsStore((state) => state.saveStatus);
  return (
    <MantineProvider theme={theme} defaultColorScheme="auto">
      <RouterProvider router={router} />
      <UpdatePrompt beforeReload={flush} unsaved={saveStatus === "failed"} />
    </MantineProvider>
  );
}
