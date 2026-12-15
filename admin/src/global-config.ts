import packageJson from '../package.json';

// ----------------------------------------------------------------------
// Cấu hình chung, lấy từ .env. Phần riêng của dự án nằm trong src/project/.

const serverUrl = (import.meta.env.VITE_SERVER_URL ?? '').replace(/\/$/, '');
const apiPrefix = (import.meta.env.VITE_API_PREFIX ?? '').replace(/^\/|\/$/g, '');

export type ConfigValue = {
  appName: string;
  appVersion: string;
  /** Base URL cho axios: VITE_SERVER_URL + VITE_API_PREFIX. */
  serverUrl: string;
  /** Prefix cho asset tĩnh trong public/ (khi deploy dưới sub-path). */
  assetsDir: string;
  auth: {
    method: 'jwt';
    /** true = bỏ qua AuthGuard (chỉ dùng khi dựng UI). */
    skip: boolean;
    /** Trang mở sau khi đăng nhập. */
    redirectPath: string;
  };
};

export const CONFIG: ConfigValue = {
  appName: import.meta.env.VITE_APP_NAME || 'Admin',
  appVersion: packageJson.version,
  serverUrl: apiPrefix ? `${serverUrl}/${apiPrefix}` : serverUrl,
  assetsDir: import.meta.env.VITE_ASSETS_DIR ?? '',
  auth: {
    method: 'jwt',
    skip: import.meta.env.VITE_AUTH_SKIP === 'true',
    redirectPath: '/dashboard',
  },
};
