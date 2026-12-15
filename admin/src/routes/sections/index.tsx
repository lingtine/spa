import type { RouteObject } from 'react-router';

import { lazy } from 'react';
import { Navigate } from 'react-router';

import { CONFIG } from 'src/global-config';

import { authRoutes } from './auth';
import { dashboardRoutes } from './dashboard';

// ----------------------------------------------------------------------

const Page404 = lazy(() => import('src/pages/error/404'));

export const routesSection: RouteObject[] = [
  { path: '/', element: <Navigate to={CONFIG.auth.redirectPath} replace /> },
  ...authRoutes,
  ...dashboardRoutes,
  { path: '*', element: <Page404 /> },
];
