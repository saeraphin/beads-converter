import { MantineProvider } from "@mantine/core";
import { RouterProvider } from "react-router/dom";
import { useCreationsStore } from "../store/creationsStore";
import { theme } from "../theme/theme";
import { router } from "./routes";

void useCreationsStore.getState().load();

export function App() {
  return (
    <MantineProvider theme={theme} defaultColorScheme="auto">
      <RouterProvider router={router} />
    </MantineProvider>
  );
}
