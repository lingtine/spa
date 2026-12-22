import type { NavData } from 'src/layouts/nav-config-dashboard';
import type { AccountLinks } from 'src/layouts/nav-config-account';

import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';

import { paths } from 'src/routes/paths';

import { Iconify } from 'src/components/iconify';

import { navIcon } from 'src/layouts/nav-config-dashboard';

// ----------------------------------------------------------------------
// Menu bên trái. Icon: public/assets/icons/navbar/<tên>.svg

export function useProjectNavData(): NavData {
  const { t } = useTranslation('spa');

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
            title: t('nav.settings'),
            path: paths.dashboard.settings,
            icon: navIcon('ic-parameter'),
          },
        ],
      },
    ],
    [t]
  );
}

/** Link trong drawer tài khoản (góc phải trên). */
export const projectAccountLinks: AccountLinks = [
  {
    label: 'Website',
    href: import.meta.env.VITE_PUBLIC_SITE_URL || '/',
    icon: <Iconify icon="solar:home-angle-bold-duotone" />,
  },
];
