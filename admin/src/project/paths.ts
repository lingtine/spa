// Đường dẫn các trang của dự án, nằm dưới /dashboard.

export const projectPaths = (root: string) => ({
  overview: root,
  bookings: `${root}/bookings`,
  calendar: `${root}/calendar`,
  staff: `${root}/staff`,
  customers: `${root}/customers`,
  packages: `${root}/packages`,
  reports: `${root}/reports`,
  resources: `${root}/resources`,
  services: `${root}/services`,
  notifications: `${root}/notifications`,
  settings: `${root}/settings`,
  miniappPreview: `${root}/miniapp-preview`,
});
