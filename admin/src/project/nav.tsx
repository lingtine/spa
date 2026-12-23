import type { NavData } from 'src/layouts/nav-config-dashboard';
import type { AccountLinks } from 'src/layouts/nav-config-account';

import { useMemo } from 'react';
import { useLocation } from 'react-router';
import { useTranslation } from 'react-i18next';

import { paths } from 'src/routes/paths';

import { useRequest } from 'src/hooks';

import { Label } from 'src/components/label';
import { Iconify } from 'src/components/iconify';

import { spaApi } from './api/spa';

import { navIcon } from 'src/layouts/nav-config-dashboard';

// ----------------------------------------------------------------------
// Menu bên trái. Icon: public/assets/icons/navbar/<tên>.svg

export function useProjectNavData(): NavData {
  const { t } = useTranslation('spa');
  const { pathname } = useLocation();
  // Số lịch chờ xác nhận cạnh mục "Lịch hẹn"; tải lại mỗi lần chuyển trang.
  const counts = useRequest(() => spaApi.bookings.counts().catch(() => null), [pathname]);
  const pending = counts.data?.pending ?? 0;

  return useMemo(
    () => [
      {
        subheader: t('nav.group'),
        items: [
          {
            title: t('nav.overview'),
            path: paths.dashboard.overview,
            icon: navIcon('ic-dashboard'),
          },
          {
            title: t('nav.bookings'),
            path: paths.dashboard.bookings,
            icon: navIcon('ic-calendar'),
            info: pending ? (
              <Label color="warning" variant="filled" title={t('nav.pendingBadge', { n: pending })}>
                {pending}
              </Label>
            ) : undefined,
          },
          {
            title: t('nav.calendar'),
            path: paths.dashboard.calendar,
            icon: navIcon('ic-kanban'),
          },
          {
            title: t('nav.customers'),
            path: paths.dashboard.customers,
            icon: navIcon('ic-user'),
          },
          {
            title: t('nav.packages'),
            path: paths.dashboard.packages,
            icon: navIcon('ic-course'),
          },
          {
            title: t('nav.reports'),
            path: paths.dashboard.reports,
            icon: navIcon('ic-analytics'),
          },
          { title: t('nav.services'), path: paths.dashboard.services, icon: navIcon('ic-product') },
          { title: t('nav.staff'), path: paths.dashboard.staff, icon: navIcon('ic-job') },
          {
            title: t('nav.resources'),
            path: paths.dashboard.resources,
            icon: navIcon('ic-folder'),
          },
          {
            title: t('nav.notifications'),
            path: paths.dashboard.notifications,
            icon: navIcon('ic-mail'),
          },
          {
            title: t('nav.miniappPreview'),
            path: paths.dashboard.miniappPreview,
            icon: <Iconify icon="solar:smartphone-2-bold" width={24} />,
          },
          {
            title: t('nav.settings'),
            path: paths.dashboard.settings,
            icon: navIcon('ic-parameter'),
          },
        ],
      },
    ],
    [t, pending]
  );
}

/** Link trong drawer tài khoản (góc phải trên). `label` là key i18n trong namespace spa. */
export const projectAccountLinks: AccountLinks = [
  {
    label: 'account.website',
    href: import.meta.env.VITE_PUBLIC_SITE_URL || '/',
    icon: <Iconify icon="solar:home-angle-bold-duotone" />,
  },
];
