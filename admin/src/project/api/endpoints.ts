import type { AuthEndpoints } from 'src/lib/endpoints';

// ----------------------------------------------------------------------
// Đường dẫn tính từ CONFIG.serverUrl (= VITE_SERVER_URL + VITE_API_PREFIX, vd http://localhost:3000/api).

export const projectAuthEndpoints: AuthEndpoints = {
  signIn: '/admin/auth/login',
  me: '/admin/auth/me',
};

export const endpoints = {
  dashboard: '/admin/dashboard',
  bookings: {
    list: '/admin/bookings',
    byId: (id: string) => `/admin/bookings/${id}`,
    counts: '/admin/bookings/counts',
  },
  availability: '/admin/availability',
  services: {
    list: '/admin/services',
    byId: (id: string) => `/admin/services/${id}`,
  },
  settings: '/admin/settings',
  businessHours: '/admin/business-hours',
  staff: {
    list: '/admin/staff',
    byId: (id: string) => `/admin/staff/${id}`,
    timeOff: (id: string) => `/admin/staff/${id}/time-off`,
    timeOffById: (id: string) => `/admin/staff-time-off/${id}`,
  },
  customers: {
    list: '/admin/customers',
    byId: (id: string) => `/admin/customers/${id}`,
  },
  packages: {
    list: '/admin/packages',
    byId: (id: string) => `/admin/packages/${id}`,
  },
  customerPackages: {
    list: '/admin/customer-packages',
    byId: (id: string) => `/admin/customer-packages/${id}`,
    sessions: (id: string) => `/admin/customer-packages/${id}/sessions`,
    sessionById: (id: string) => `/admin/package-sessions/${id}`,
  },
  reports: '/admin/reports',
  resources: {
    list: '/admin/resources',
    byId: (id: string) => `/admin/resources/${id}`,
  },
  dayOffs: {
    list: '/admin/day-offs',
    byId: (id: string) => `/admin/day-offs/${id}`,
  },
  notifications: {
    list: '/admin/notifications',
    resend: (id: string) => `/admin/notifications/${id}/resend`,
  },
  reminders: '/admin/reminders',
};
