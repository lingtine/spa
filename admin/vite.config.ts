import path from 'path';
import { defineConfig, loadEnv } from 'vite';
import checker from 'vite-plugin-checker';
import react from '@vitejs/plugin-react-swc';

// ----------------------------------------------------------------------

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const PORT = Number(env.VITE_PORT) || 8081;

  // Dev: proxy /<VITE_API_PREFIX> sang backend để khỏi phải cấu hình CORS (để trống VITE_SERVER_URL).
  const apiPrefix = `/${(env.VITE_API_PREFIX || 'api').replace(/^\/|\/$/g, '')}`;
  const proxy = env.VITE_DEV_PROXY
    ? { [apiPrefix]: { target: env.VITE_DEV_PROXY, changeOrigin: true } }
    : undefined;

  return {
    plugins: [
      react(),
      checker({
        typescript: true,
        eslint: {
          useFlatConfig: true,
          lintCommand: 'eslint "./src/**/*.{js,jsx,ts,tsx}"',
          dev: { logLevel: ['error'] },
        },
        overlay: { position: 'tl', initialIsOpen: false },
      }),
    ],
    resolve: {
      alias: [{ find: /^src(.+)/, replacement: path.resolve(process.cwd(), 'src/$1') }],
    },
    server: { port: PORT, host: true, proxy },
    preview: { port: PORT, host: true },
  };
});
