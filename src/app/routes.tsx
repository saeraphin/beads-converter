import { createHashRouter, Navigate } from "react-router";
import { AdjustScreen } from "../screens/AdjustScreen";
import { ColorsScreen } from "../screens/ColorsScreen";
import { CreationsScreen } from "../screens/CreationsScreen";
import { EditScreen } from "../screens/EditScreen";
import { HomeScreen } from "../screens/HomeScreen";
import { PrintScreen } from "../screens/PrintScreen";
import { Layout } from "./Layout";
import { paths } from "./paths";

// Hash URLs: GitHub Pages cannot serve deep links of a single-page app.
export const router = createHashRouter([
  {
    element: <Layout />,
    children: [
      { path: paths.home, element: <HomeScreen /> },
      { path: paths.adjust, element: <AdjustScreen /> },
      { path: paths.colors, element: <ColorsScreen /> },
      { path: paths.edit, element: <EditScreen /> },
      { path: paths.print, element: <PrintScreen /> },
      { path: paths.creations, element: <CreationsScreen /> },
      { path: "*", element: <Navigate to={paths.home} replace /> },
    ],
  },
]);
