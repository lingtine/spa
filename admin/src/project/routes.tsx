import type { RouteObject } from 'react-router';

import { lazy } from 'react';

// ----------------------------------------------------------------------
// Các trang con của /dashboard. Đường dẫn khớp src/project/paths.ts.

const OverviewPage = lazy(() => import('./pages/overview'));
const BookingsPage = lazy(() => import('./pages/bookings'));
const ServicesPage = lazy(() => import('./pages/services'));
const CalendarPage = lazy(() => import('./pages/calendar'));
const StaffPage = lazy(() => import('./pages/staff'));
const CustomersPage = lazy(() => import('./pages/customers'));
const PackagesPage = lazy(() => import('./pages/packages'));
const ReportsPage = lazy(() => import('./pages/reports'));
const ResourcesPage = lazy(() => import('./pages/resources'));
const NotificationsPage = lazy(() => import('./pages/notifications'));
const SettingsPage = lazy(() => import('./pages/settings'));
const MiniappPreviewPage = lazy(() => import('./pages/miniapp-preview'));

export const projectDashboardRoutes: RouteObject[] = [
  { index: true, element: <OverviewPage /> },
  { path: 'bookings', element: <BookingsPage /> },
  { path: 'calendar', element: <CalendarPage /> },
  { path: 'services', element: <ServicesPage /> },
  { path: 'staff', element: <StaffPage /> },
  { path: 'customers', element: <CustomersPage /> },
  { path: 'packages', element: <PackagesPage /> },
  { path: 'reports', element: <ReportsPage /> },
  { path: 'resources', element: <ResourcesPage /> },
  { path: 'notifications', element: <NotificationsPage /> },
  { path: 'settings', element: <SettingsPage /> },
  { path: 'miniapp-preview', element: <MiniappPreviewPage /> },
];
