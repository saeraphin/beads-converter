import { MantineProvider } from '@mantine/core';
import { RouterProvider } from 'react-router/dom';
import { UpdatePrompt } from '../components/UpdatePrompt';
import { router } from './routes';
import { theme } from './theme';

export function App() {
  return (
    <MantineProvider theme={theme} defaultColorScheme="auto">
      <RouterProvider router={router} />
      <UpdatePrompt />
    </MantineProvider>
  );
}
