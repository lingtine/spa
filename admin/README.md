# Admin starter (Vite + React + MUI)

Bộ source admin dùng lại được cho nhiều dự án, tách từ phần lõi của dicar (`lingtine/dicar`, Minimal kit 7). Sen Spa là dự án đầu tiên dùng nó: toàn bộ phần riêng của Sen Spa nằm trong `src/project/`.

## Chạy local (Sen Spa)

```bash
# Terminal 1: backend
cd web && npm run dev            # http://localhost:3000, có /api/admin/*

# Terminal 2: admin
cd admin
cp .env.example .env
npm install
npm run dev                      # http://localhost:8081 (cổng bận thì Vite tự lấy 8082…)
```

Đăng nhập bằng `ADMIN_USER` / `ADMIN_PASSWORD` của backend (local lấy từ `web/.dev.vars`). Khi dev, Vite proxy `/api` sang `VITE_DEV_PROXY` nên không phải cấu hình CORS.

Lệnh khác: `npm run build` (tsc + vite build ra `dist/`), `npm run typecheck`, `npm run lint`, `npm run fm:fix`, `npm run i18n:check` (so key giữa `locales/vi` và `locales/en`).

## Cấu trúc

```
src/
  project/            ← RIÊNG TỪNG DỰ ÁN (clone sang dự án mới thì thay thư mục này)
    paths.ts          đường dẫn các trang dưới /dashboard
    routes.tsx        route con của /dashboard (lazy)
    nav.tsx           menu trái + link trong drawer tài khoản
    theme.ts          màu thương hiệu / font
    api/endpoints.ts  endpoint auth mà lõi cần + endpoint nghiệp vụ
    api/*.ts          client gọi API, kiểu dữ liệu
    components/       component nghiệp vụ
    pages/            các trang
  locales/<lng>/*.json  mỗi file là một namespace; dự án thêm file riêng (Sen Spa: spa.json)
  public/logo/          logo-single.svg, logo-full.svg (thay theo dự án), public/favicon.svg

  ── LÕI DÙNG CHUNG (hạn chế sửa theo dự án) ──
  auth/               JWT: đăng nhập, AuthProvider, AuthGuard/GuestGuard
  lib/axios.ts        axios + gắn token + xử lý 401 (refresh nếu backend có)
  lib/endpoints.ts    hợp đồng auth mà lõi giả định
  layouts/            dashboard (menu dọc/ngang/mini), auth split, simple
  components/         custom-data-grid, hook-form (Field.Text/Select/Switch), page-header,
                      snackbar, confirm-dialog, chart, upload, rich-text-editor, label, iconify…
  hooks/              useRequest, useDebounce, useBoolean
  theme/, routes/, utils/, global-config.ts
```

Lõi chỉ đọc `src/project/` qua 6 điểm cố định: `paths.ts`, `routes.tsx`, `nav.tsx` (`useProjectNavData`, `projectAccountLinks`), `theme.ts`, `api/endpoints.ts` (`projectAuthEndpoints`).

## Hợp đồng backend mà lõi giả định

| | Request | Response |
|---|---|---|
| Đăng nhập | `POST signIn` `{ username, password }` | `{ accessToken, refreshToken?, user? }` · 401 sai mật khẩu · 429 quá nhiều lần · 503 chưa cấu hình |
| Người dùng hiện tại | `GET me` + `Authorization` | `{ user }` hoặc object user |
| Refresh (tuỳ chọn) | `POST refresh` `{ refreshToken }` | `{ accessToken }` |
| Lỗi | – | `{ error: "MA_LOI", message }` — `error` được đưa vào `ApiError.code` để dịch |

Header mặc định `Authorization: Bearer <token>`. Backend nhận token trần (như dicar) thì đặt `VITE_AUTH_HEADER_PREFIX=` (rỗng). Token lưu ở `sessionStorage`, nên đóng tab là phải đăng nhập lại.

## Dùng cho dự án mới

1. Copy thư mục `admin/` sang repo mới (bỏ `node_modules`, `dist`, `.env`).
2. Sửa `package.json` (`name`), `.env.example` / `.env` (`VITE_APP_NAME`, URL backend).
3. Thay `src/project/`: khai báo `paths`, `routes`, `nav`, `theme`, `api/endpoints.ts` (signIn/me của backend mới), viết `pages/`.
4. Thêm bản dịch `src/locales/vi/<ns>.json` và `en/<ns>.json`, gọi `useTranslation('<ns>')`.
5. Thay `public/logo/*.svg`, `public/favicon.svg`.
6. `npm install && npm run dev`.

Ví dụ thêm trang: tạo `src/project/pages/customers.tsx`, thêm `customers: \`${root}/customers\`` vào `paths.ts`, `{ path: 'customers', element: <CustomersPage /> }` vào `routes.tsx`, một mục trong `nav.tsx`.

## Trang của Sen Spa

| Trang | API (`web/src/app/api/admin`) |
|---|---|
| Tổng quan: 4 chỉ số, biểu đồ 7 ngày, lịch hôm nay | `GET /admin/dashboard` |
| Lịch hẹn: lọc ngày/trạng thái/nguồn, tìm, phân trang, đổi trạng thái, tạo lịch | `GET/POST /admin/bookings`, `PATCH /admin/bookings/:id` |
| Dịch vụ: thêm/sửa, bật/tắt | `GET/POST /admin/services`, `PATCH /admin/services/:id` |
| Thông báo ZNS: log, gửi lại, chạy nhắc lịch | `GET /admin/notifications`, `POST …/:id/resend`, `POST /admin/reminders` |
| Cài đặt: thông tin spa, giờ, quy tắc, ngày nghỉ | `GET/PUT /admin/settings`, `GET/POST /admin/day-offs`, `DELETE /admin/day-offs/:id` |

## Deploy

`npm run build` ra `dist/` tĩnh (SPA). Host ở đâu cũng được, miễn mọi đường dẫn đều trả về `index.html` (vd Cloudflare Pages/Workers static assets với SPA fallback). Khi build production:

- `VITE_SERVER_URL=https://<domain backend>` và để trống `VITE_DEV_PROXY`.
- Thêm domain admin vào `CORS_ORIGINS` của backend (secret/variable của Worker).

Production hiện tại: CI (job `admin` + `deploy-admin` trong `.github/workflows/ci.yml`) build với `VITE_SERVER_URL=vars.API_BASE_URL` rồi `wrangler deploy` theo `admin/wrangler.jsonc` (Worker `spa`, chỉ static assets, SPA fallback) → https://spa.lingtine.workers.dev. Không bật Git build của Cloudflare cho Worker này: nó đưa lên source chưa build (trang trắng `%VITE_APP_NAME%`).

## Khác với dicar

- Bỏ toàn bộ nghiệp vụ dicar-core/gara, firebase, socket, vietmap, store zustand theo dự án, cơ chế `VITE_APP_PROJECT_TYPE`.
- Dùng `@mui/x-data-grid` bản MIT thay cho `x-data-grid-premium`, và **bỏ `licenseStatus.js` / script `copy-license-files`**, vốn vá `@mui/x-license` để bỏ qua kiểm tra license. Cần tính năng Premium (gom nhóm, tổng hợp, xuất Excel sẵn) thì mua license MUI X và dùng `LicenseInfo.setLicenseKey`.
- Bỏ gói `iodash` (gói npm độc hại đã bị gỡ, chỉ còn bản giữ chỗ `0.0.1-security`).
- MUI ghim `7.0.2`, framer-motion `~12.9` (kèm `overrides` cho `motion-dom`/`motion-utils`), TypeScript `~5.8`, đúng bộ phiên bản dicar đang chạy. Nâng lên MUI 7.3+ cần sửa kiểu ở `theme/core/components/*` (`borderRadius` thành `number | string`, `variants`).
- Theme/layout lấy từ Minimal kit (template thương mại). Dùng cho dự án mới cần nằm trong phạm vi license Minimal mà nhóm đang có.
