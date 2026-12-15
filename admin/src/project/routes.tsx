import type { RouteObject } from 'react-router';

import { lazy } from 'react';

// ----------------------------------------------------------------------
// Các trang con của /dashboard. Đường dẫn khớp src/project/paths.ts.

const OverviewPage = lazy(() => import('./pages/overview'));
const BookingsPage = lazy(() => import('./pages/bookings'));
const ServicesPage = lazy(() => import('./pages/services'));
const NotificationsPage = lazy(() => import('./pages/notifications'));
const SettingsPage = lazy(() => import('./pages/settings'));

export const projectDashboardRoutes: RouteObject[] = [
  { index: true, element: <OverviewPage /> },
  { path: 'bookings', element: <BookingsPage /> },
  { path: 'services', element: <ServicesPage /> },
  { path: 'notifications', element: <NotificationsPage /> },
  { path: 'settings', element: <SettingsPage /> },
];
