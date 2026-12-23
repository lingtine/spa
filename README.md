# Sen Spa – Hệ thống đặt lịch (Web + Admin SPA + Zalo Mini App + ZNS)

```
booking_spa/
  web/       Next.js 15: landing song ngữ, wizard đặt lịch, tra cứu/đổi/hủy, API (cả `/api/admin/*`), ZNS
  admin/     Admin SPA (Vite + React + MUI, starter dùng lại cho dự án khác) — gọi /api/admin/*
  miniapp/   Zalo Mini App (ZMP + React + zmp-ui): đặt lịch trong Zalo, "Lịch của tôi"
```

Tài liệu phân tích luồng (kiến trúc, trạng thái, ZNS, thiết kế UI): artifact "Phân tích luồng Booking Spa".

## 1. Chạy web + admin (local)

Database là Cloudflare D1 (SQLite). Ở local, D1 nằm trong `web/.wrangler/state`.

```bash
cd web
cp .env.example .env              # chỉ giá trị public (bị đóng gói vào bundle)
cp .dev.vars.example .dev.vars    # secret local: ADMIN_PASSWORD, SESSION_SECRET…
npm install
npm run db:migrate:local          # áp migrations/*.sql vào D1 local
npm run db:seed:local             # 10 dịch vụ + booking mẫu
npm run dev                       # http://localhost:3000 (Next dev, dùng D1 local)
npm run preview                   # build OpenNext + chạy đúng runtime Workers tại http://localhost:8787
```

- Landing: `http://localhost:3000/vi` (hoặc `/en`)
- Đặt lịch: `/vi/booking`, tra cứu: `/vi/booking/lookup`
- Admin: chạy app `admin/` (xem mục *Admin* bên dưới). Đường dẫn cũ `/vi/admin` chỉ chuyển hướng tới `NEXT_PUBLIC_ADMIN_URL` (chưa đặt thì hiện thông báo trang quản trị đã chuyển).

### API dùng chung (web + Mini App)

| Method | Path | Mô tả |
|---|---|---|
| GET | `/api/services?locale=vi` | Dịch vụ đang bật |
| GET | `/api/settings` | Giờ mở cửa, hotline, địa chỉ |
| GET | `/api/staff?serviceId=` | KTV làm được dịch vụ (rỗng = spa chưa dùng KTV, ẩn bước chọn) |
| GET | `/api/availability?date=YYYY-MM-DD&serviceId=&staffId=` | Slot còn chỗ (giờ theo thứ, nghỉ trưa, buffer, KTV, phòng/giường) |
| POST | `/api/bookings` | Tạo booking (201, kèm `payUrl` nếu phải cọc) · 409 kín/quá khứ/`TOO_FAR` · 403 `BLOCKED` · 429 spam |
| POST | `/api/bookings/:code/reschedule` `{phone,date,startTime}` | Khách tự đổi lịch (tối đa 2 lần, cùng hạn chót với hủy) |
| POST | `/api/bookings/:code/pay` | Link thanh toán cọc mới (409 `TOO_LATE` nếu hết giờ giữ chỗ) |
| GET | `/api/payments/vnpay/ipn` · `/api/payments/vnpay/return` | VNPay gọi về (IPN là nguồn chính, idempotent) · trình duyệt quay về |
| POST | `/api/reviews` `{code,token,rating,comment}` | Khách đánh giá (link ký trong ZNS REVIEW) |
| GET | `/api/bookings/lookup?code=&phone=` | Tra cứu |
| POST | `/api/bookings/:code/cancel` `{phone}` | Khách tự hủy (409 `TOO_LATE` nếu sát giờ) |
| POST | `/api/zalo/auth` `{accessToken, phoneToken}` | Đổi token Mini App → session + profile |
| GET | `/api/zalo/my-bookings` (Bearer session) | Lịch của user Zalo |
| GET | `/api/zalo/packages` (Bearer session) | Liệu trình của khách có SĐT được Zalo xác thực (`phoneVerified: false` nếu phiên chưa có SĐT từ Zalo) |
| POST | `/api/cron/reminders` (header `x-cron-secret`) | Job định kỳ: hủy lịch giữ chỗ quá hạn, nhắc lịch, nhắc liệu trình còn buổi, dọn rate limit |

CORS: đặt `CORS_ORIGINS` trong `.dev.vars` (local) hoặc `vars`/secret của Worker (Mini App chạy local là `http://localhost:3001`, trong Zalo là `https://h5.zdn.vn`).

### Admin (`admin/`)

Admin SPA dựng từ lõi dicar, là trang quản trị duy nhất (mini admin cũ trong `web` đã gỡ). Chạy `npm run dev` trong `web` rồi trong `admin` (xem `admin/README.md`). API riêng cho admin, xác thực `Authorization: Bearer <token>`:

| Method | Path | Mô tả |
|---|---|---|
| POST | `/api/admin/auth/login` `{username,password}` | Trả `accessToken` (JWT 7 ngày, ký bằng `SESSION_SECRET`) |
| GET | `/api/admin/auth/me` | Người dùng hiện tại |
| GET | `/api/admin/dashboard` | Chỉ số hôm nay, lịch hôm nay, 7 ngày gần nhất |
| GET/POST | `/api/admin/bookings?date|from&to&staffId&status&q` · PATCH `/api/admin/bookings/:id` | Danh sách / lịch · tạo lịch tay · PATCH `{status}`, `{date,startTime,staffId?}` (đổi lịch), `{paymentStatus: REFUNDED|FORFEITED}` hoặc `{customerPackageId}` (trừ vào / gỡ khỏi liệu trình) |
| GET/PUT | `/api/admin/business-hours` | Giờ mở cửa 7 ngày, nghỉ trưa |
| GET/POST | `/api/admin/staff` · PATCH `…/:id` · POST `…/:id/time-off` · DELETE `/api/admin/staff-time-off/:id` | KTV, ca làm, dịch vụ làm được, ngày nghỉ |
| GET/POST | `/api/admin/resources` · PATCH/DELETE `…/:id` | Loại phòng/giường và số lượng |
| GET | `/api/admin/customers?q&filter` · GET/PATCH `…/:id` | Hồ sơ khách (lịch sử, ghi chú, chặn) |
| GET/POST | `/api/admin/packages` · PATCH `…/:id` | Bảng giá liệu trình (gói buổi trả trước của một dịch vụ) |
| GET/POST | `/api/admin/customer-packages?customerId|phone&serviceId&status&usable&q` · GET/PATCH `…/:id` | Liệu trình đã bán kèm số buổi đã dùng / đã đặt / còn trống · bán tại quầy · sửa hạn, ghi chú, huỷ |
| POST | `/api/admin/customer-packages/:id/sessions` · DELETE `/api/admin/package-sessions/:id` | Trừ tay một buổi · hoàn lại một buổi |
| GET | `/api/admin/reports?from&to` | Doanh thu, lấp đầy, no-show, hủy, đánh giá theo ngày/dịch vụ/KTV; `packages` = liệu trình bán trong kỳ |
| GET/POST | `/api/admin/services` · PATCH `/api/admin/services/:id` | Dịch vụ |
| GET/PUT | `/api/admin/settings` | Cài đặt |
| GET/POST | `/api/admin/day-offs` · DELETE `/api/admin/day-offs/:id` | Ngày nghỉ |
| GET | `/api/admin/notifications` · POST `…/:id/resend` · POST `/api/admin/reminders` | Log ZNS, gửi lại, chạy nhắc lịch |

Deploy admin ở domain khác thì thêm domain đó vào `CORS_ORIGINS`.

### Cron nhắc lịch

Trên Cloudflare, Cron Trigger trong `wrangler.jsonc` chạy `worker.ts` mỗi 15 phút, gọi `POST /api/cron/reminders` kèm `CRON_SECRET`. Thử ở local khi đang `npm run preview`:

```
curl "http://localhost:8787/cdn-cgi/handler/scheduled?cron=*/15+*+*+*+*"
```

## 2. Deploy lên Cloudflare Workers

`web/` build bằng OpenNext (`@opennextjs/cloudflare`) thành một Worker, có binding D1 `DB` và Cron Trigger 15 phút gọi nhắc lịch (`web/worker.ts`). Cấu hình ở `web/wrangler.jsonc`.

Cách nhanh nhất là để GitHub Actions deploy (xem mục CI/CD). Deploy tay từ máy:

```bash
cd web
npx wrangler login
npm run db:migrate:remote        # lần đầu: wrangler tra D1 theo tên; chưa có thì chạy `npx wrangler d1 create sen-spa-db`
npm run db:seed:remote           # chỉ khi bảng dịch vụ còn trống
npx wrangler secret put ADMIN_PASSWORD
npx wrangler secret put SESSION_SECRET
npx wrangler secret put CRON_SECRET
npm run deploy
```

`wrangler.jsonc` không chứa `database_id`: wrangler gắn binding `DB` vào D1 tên `sen-spa-db`, chưa có thì tạo khi deploy.

> Không đặt secret trong `web/.env`. OpenNext đóng gói `.env` vào bundle Worker lúc build. Secret local để ở `.dev.vars`; production dùng `wrangler secret` hoặc GitHub secrets. Khi thiếu `ADMIN_PASSWORD`/`SESSION_SECRET` ở production, đăng nhập admin bị tắt thay vì dùng mật khẩu mặc định.

Khi có Zalo: `npx wrangler secret put ZALO_OA_ACCESS_TOKEN`, `npx wrangler secret put ZALO_APP_SECRET`, điền template ID vào `vars` trong `wrangler.jsonc`, đổi `ZALO_ZNS_MODE` thành `live`, rồi `npm run deploy`.

Sau khi deploy, đặt `NEXT_PUBLIC_SITE_URL` trong `.env` thành domain thật, thêm domain đó vào `CORS_ORIGINS` nếu Mini App gọi từ domain khác, và đặt `VITE_API_BASE` của Mini App thành URL Worker.

Đổi schema: sửa `prisma/schema.prisma`, chạy `npm run db:migration:new > migrations/000N_ten.sql`, rồi `db:migrate:local` / `db:migrate:remote`.

Lưu ý: D1 không có interactive transaction, nên `createBooking` kiểm tra lại sức chứa sau khi ghi và tự xóa nếu vượt. Giới hạn chống spam đang lưu trong bộ nhớ từng isolate; muốn chặt hơn dùng Cloudflare Rate Limiting binding.

### CI/CD với GitHub Actions

File `.github/workflows/ci.yml` chạy:

| Khi nào | Việc |
|---|---|
| Mọi PR và push | `web`: typecheck, lint, kiểm tra migration D1 khớp `schema.prisma`, build OpenNext, đo dung lượng Worker. `miniapp`: typecheck, build `www/` (tải về ở mục Artifacts). |
| Push vào `main` | Sau khi hai job trên qua: áp migration D1 lên Cloudflare rồi `wrangler deploy` đúng bản đã build. |

Cài đặt một lần trên GitHub (Settings → Environments → `production`):

1. **Secrets bắt buộc**:
   - `CLOUDFLARE_API_TOKEN`: dash.cloudflare.com → My Profile → API Tokens, mẫu "Edit Cloudflare Workers", thêm quyền **Account · D1 · Edit**.
   - `CLOUDFLARE_ACCOUNT_ID`.
2. **Secrets runtime** (CI đồng bộ sang Worker sau mỗi lần deploy):
   - `ADMIN_PASSWORD`: chưa đặt thì admin bị khoá đăng nhập.
   - `SESSION_SECRET`, `CRON_SECRET`: không đặt thì CI tự sinh một lần và giữ nguyên các lần sau.
   - `ZALO_OA_ACCESS_TOKEN`, `ZALO_APP_SECRET`: khi bật ZNS / Mini App thật.
3. **Variables** (Settings → Secrets and variables → Actions → Variables): `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_ZALO_OA_URL`, `NEXT_PUBLIC_ZALO_MINIAPP_URL`, `NEXT_PUBLIC_ADMIN_URL` (URL admin SPA, để `/vi/admin` chuyển hướng), `API_BASE_URL` (URL Worker cho Mini App), `ZALO_OA_ID`.

Job deploy: tạo D1 nếu chưa có → áp migration → nạp dịch vụ mẫu nếu bảng trống → `wrangler deploy` → đồng bộ secret → in URL ở trang tóm tắt của run.

Nên bật branch protection cho `main` và yêu cầu hai check `Web · …` và `Mini App · …` qua trước khi merge. Có thể thêm người duyệt cho environment `production` để mỗi lần deploy chờ bấm duyệt.

Mini App chưa tự deploy vì `zmp deploy` cần đăng nhập Zalo tương tác; tải `miniapp-www` từ CI hoặc chạy `npm run deploy` trong `miniapp/`.

## 3. ZNS (Zalo Notification Service)

Mặc định `ZALO_ZNS_MODE=mock`: không gọi Zalo, chỉ ghi bảng `Notification` (xem ở Admin → Thông báo ZNS). Để gửi thật:

1. Tạo Zalo OA đã xác thực, bật ZNS, lấy `access_token` OA (nên dùng refresh token, cập nhật `ZALO_OA_ACCESS_TOKEN`).
2. Đăng ký các template ZNS với các tham số dưới đây, lấy template ID điền vào `.env`, đặt `ZALO_ZNS_MODE=live`.

| Sự kiện | Env | Tham số template (`template_data`) |
|---|---|---|
| Xác nhận | `ZALO_ZNS_TEMPLATE_CONFIRM` | `customer_name, service_name, booking_date, booking_time, booking_code, price, spa_name, hotline` |
| Nhắc lịch | `ZALO_ZNS_TEMPLATE_REMIND` | như trên |
| Hủy | `ZALO_ZNS_TEMPLATE_CANCEL` | như trên |
| Đã nhận lịch (chờ xác nhận) | `ZALO_ZNS_TEMPLATE_CREATED` | như trên |
| Đổi lịch | `ZALO_ZNS_TEMPLATE_RESCHEDULE` | như trên |
| Xin đánh giá | `ZALO_ZNS_TEMPLATE_REVIEW` | như trên + `review_url` |
| Nhắc liệu trình còn buổi | `ZALO_ZNS_TEMPLATE_PACKAGE_REMIND` | `customer_name, package_name, remaining_sessions, total_sessions, expiry_date, package_price, booking_url, spa_name, hotline` |

Template nào để trống ID thì sự kiện đó chỉ ghi log, không gửi.

Gợi ý nội dung template:

- **Xác nhận**: "Chào {customer_name}, lịch {service_name} lúc {booking_time} ngày {booking_date} tại {spa_name} đã được xác nhận. Mã đặt lịch: {booking_code}. Hotline {hotline}."
- **Nhắc lịch**: "{spa_name} nhắc bạn: {service_name} lúc {booking_time} ngày {booking_date}. Cần đổi lịch vui lòng gọi {hotline}. Mã {booking_code}."
- **Hủy**: "Lịch {service_name} ngày {booking_date} lúc {booking_time} (mã {booking_code}) đã được hủy. Đặt lại qua Mini App hoặc gọi {hotline}."

Luồng: tạo lịch chờ xác nhận → CREATED (bật *Tự xác nhận* thì gửi CONFIRM ngay); đổi lịch → RESCHEDULE; hoàn thành → REVIEW; admin **Xác nhận** → CONFIRM; cron → REMIND (một lần, ghi `reminderSentAt`); khách/admin **Hủy** → CANCEL. Mọi lần gửi đều có log, lỗi có nút gửi lại.

### Liệu trình (gói buổi trả trước)

Admin → *Liệu trình*: tab **Bảng giá gói** tạo gói (dịch vụ, số buổi, giá, số ngày hiệu lực), tab **Đã bán** theo dõi từng liệu trình của khách. Bán tại quầy bằng nút *Bán liệu trình* (hoặc trong hồ sơ khách); tiền bán cộng vào tổng chi tiêu của khách và hiện ở Báo cáo → *Bán liệu trình*.

- Một buổi **đã dùng** khi lịch dùng liệu trình chuyển *Hoàn thành*, hoặc khi lễ tân bấm *Trừ một buổi* (khách đến không đặt lịch). Lịch đang mở giữ một buổi ở trạng thái **đã đặt**; huỷ lịch thì buổi được nhả.
- Lịch dùng liệu trình tính 0đ cho dịch vụ chính (dịch vụ thêm vẫn tính tiền) và không phải đặt cọc. Bật *Khách không đến vẫn bị trừ một buổi* ở Cài đặt → Quy tắc đặt lịch nếu spa áp dụng.
- Đặt bằng liệu trình: admin chọn ở form *Tạo lịch* (tự gợi ý khi SĐT có liệu trình còn buổi) hoặc bấm *Trừ vào liệu trình* trong chi tiết một lịch có sẵn. Mini App tự gợi ý ở bước xác nhận và có trang *Cá nhân → Liệu trình của tôi*.
- Quyền dùng liệu trình trên Mini App dựa vào **SĐT do Zalo xác thực** (nằm trong phiên đăng nhập), không dựa vào SĐT gõ tay. Website chỉ có SĐT gõ tay nên đặt như thường, lễ tân trừ vào liệu trình sau.
- Nhắc quay lại: Cài đặt → Thông báo → *Nhắc khách còn buổi liệu trình sau N ngày*. Cron gửi ZNS `PACKAGE_REMIND` cho khách còn buổi, chưa có lịch sắp tới, đã N ngày kể từ buổi gần nhất; mỗi đợt một lần, chỉ gửi 9h–20h. Đây là tin chăm sóc khách hàng, đăng ký template loại tương ứng trên Zalo.

### Đặt cọc (VNPay)

Tắt mặc định. Bật ở Admin → Cài đặt → *Đặt cọc online*: cọc mọi lịch online, hoặc chỉ khách từng không đến; tính theo % giá hoặc số tiền cố định. Cần `VNPAY_TMN_CODE`, `VNPAY_HASH_SECRET` (đăng ký sandbox tại sandbox.vnpayment.vn/devreg; production đặt thêm `VNPAY_URL`). Khai báo IPN URL ở cổng VNPay: `https://<domain>/api/payments/vnpay/ipn`.

- Lịch cần cọc tạo ở PENDING, giữ chỗ `depositExpireMin` phút; quá giờ chưa trả thì nhả chỗ (cron hủy, không gửi ZNS).
- Trả xong → CONFIRMED + ZNS CONFIRM. IPN gửi lại nhiều lần chỉ ghi một lần.
- Hủy lịch đã cọc → *Chờ hoàn cọc*; admin hoàn tiền tay rồi bấm *Đã hoàn cọc* (hoặc *Giữ cọc*). Không đến → giữ cọc.
- Khách vượt ngưỡng no-show: khi bật cọc thì phải cọc mới đặt được; khi tắt cọc thì bị chặn đặt online.
- Mini App mở link VNPay bằng `openWebview`. Nếu Zalo yêu cầu dùng Zalo Checkout cho thanh toán trong Mini App, thêm adapter mới theo interface `PaymentProvider` (`web/src/lib/payments/types.ts`).

## 4. Zalo Mini App

```bash
cd miniapp
cp .env.example .env        # VITE_API_BASE=http://localhost:3000, VITE_ZALO_OA_ID
npm install
npm run dev                 # chạy trong trình duyệt thường: http://localhost:3001 (SDK Zalo được giả lập)
npm start                   # zmp start: chạy trong Zalo Mini App Studio / quét QR bằng Zalo
npm run deploy              # zmp deploy (cần zmp login và App ID)
```

Cần trên https://mini.zalo.me: tạo Mini App, liên kết OA, xin duyệt quyền **Số điện thoại** (`getPhoneNumber`) với mô tả "gửi xác nhận lịch hẹn qua ZNS". `ZALO_APP_SECRET` của Mini App đặt ở `web/.env` để backend đổi phone token lấy SĐT.

Khi chạy ngoài Zalo (dev), Mini App gửi `devUserId` tới `/api/zalo/auth`; backend chỉ chấp nhận ở `NODE_ENV !== production`.

## 5. Kiểm tra nhanh

- Đặt lịch web → có mã `SPA-XXXXXX`, trạng thái Chờ xác nhận.
- Admin → Xác nhận → Thông báo ZNS có dòng CONFIRM (MOCK).
- Admin → "Chạy nhắc lịch ngay" với booking đã xác nhận trong 24h → REMIND, chạy lần hai không gửi lại.
- Đặt quá sức chứa cùng khung giờ → 409 `SLOT_TAKEN`.
- Mini App → đặt lịch → trong admin hiện nguồn **Mini App**, "Lịch của tôi" hiện booking và hủy được.
- Admin → Liệu trình → bán một gói cho một SĐT → *Tạo lịch* với SĐT đó tự chọn liệu trình → hoàn thành lịch → liệu trình tăng một buổi đã dùng.
