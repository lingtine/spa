// Đường dẫn các trang của dự án, nằm dưới /dashboard.

export const projectPaths = (root: string) => ({
  overview: root,
  bookings: `${root}/bookings`,
  services: `${root}/services`,
  notifications: `${root}/notifications`,
  settings: `${root}/settings`,
});
