import { createHashRouter, Navigate } from 'react-router';
import { AdjustScreen } from '../screens/AdjustScreen';
import { ColorsScreen } from '../screens/ColorsScreen';
import { CreationsScreen } from '../screens/CreationsScreen';
import { EditScreen } from '../screens/EditScreen';
import { HomeScreen } from '../screens/HomeScreen';
import { Layout } from './Layout';

// Hash URLs: GitHub Pages cannot serve deep links of a single-page app.
export const router = createHashRouter([
  {
    element: <Layout />,
    children: [
      { path: '/', element: <HomeScreen /> },
      { path: '/adjust', element: <AdjustScreen /> },
      { path: '/colors', element: <ColorsScreen /> },
      { path: '/edit', element: <EditScreen /> },
      { path: '/creations', element: <CreationsScreen /> },
      { path: '*', element: <Navigate to="/" replace /> },
    ],
  },
]);
