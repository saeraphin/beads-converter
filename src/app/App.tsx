import { MantineProvider } from "@mantine/core";
import { RouterProvider } from "react-router/dom";
import { UpdatePrompt } from "../components/UpdatePrompt";
import { theme } from "../theme/theme";
import { router } from "./routes";

export function App() {
  return (
    <MantineProvider theme={theme} defaultColorScheme="auto">
      <RouterProvider router={router} />
      <UpdatePrompt />
    </MantineProvider>
  );
}
