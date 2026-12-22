-- Mini App: customer self-service profile + privacy policy / terms edited in admin settings.
ALTER TABLE "Setting" ADD COLUMN "privacyPolicy" TEXT NOT NULL DEFAULT '';
ALTER TABLE "Setting" ADD COLUMN "termsOfUse" TEXT NOT NULL DEFAULT '';
ALTER TABLE "Customer" ADD COLUMN "birthday" TEXT;
ALTER TABLE "Customer" ADD COLUMN "gender" TEXT;

-- Starter text so the Mini App pages are not empty; the spa edits it in admin > Settings > Policies.
UPDATE "Setting" SET "privacyPolicy" = 'Sen Spa tôn trọng và bảo vệ thông tin cá nhân của khách hàng. Chính sách này giải thích thông tin nào được thu thập khi bạn dùng Mini App và website, dùng vào việc gì và bạn có những quyền gì.

1. Thông tin thu thập
- Họ tên, số điện thoại, email, ngày sinh, giới tính do bạn cung cấp khi đặt lịch hoặc cập nhật hồ sơ.
- Mã định danh Zalo (khi bạn đăng nhập bằng Zalo) để hiển thị lịch hẹn của bạn.
- Lịch sử đặt lịch, dịch vụ đã dùng và đánh giá.

2. Mục đích sử dụng
- Xác nhận, nhắc lịch và hỗ trợ đổi, hủy lịch hẹn.
- Gửi thông báo về lịch hẹn qua Zalo OA khi bạn đồng ý.
- Cải thiện chất lượng dịch vụ.

3. Chia sẻ thông tin
Sen Spa không bán hay cho thuê thông tin của bạn. Thông tin chỉ được chia sẻ với đơn vị cung cấp hạ tầng (máy chủ, cổng thanh toán, Zalo) trong phạm vi cần thiết để cung cấp dịch vụ, hoặc khi pháp luật yêu cầu.

4. Lưu trữ và bảo mật
Dữ liệu được lưu trên máy chủ có mã hóa đường truyền và chỉ nhân viên được phân quyền mới truy cập.

5. Quyền của bạn
Bạn có thể xem, sửa thông tin trong mục Cá nhân, hoặc liên hệ hotline để yêu cầu xóa dữ liệu.

6. Liên hệ
Mọi thắc mắc về chính sách này, vui lòng gọi hotline hoặc nhắn Zalo OA của spa.', "termsOfUse" = 'Khi sử dụng Mini App và website đặt lịch của Sen Spa, bạn đồng ý với các điều khoản dưới đây.

1. Đặt lịch
- Thông tin đặt lịch (họ tên, số điện thoại) cần chính xác để spa liên hệ xác nhận.
- Lịch hẹn có thể ở trạng thái Chờ xác nhận cho tới khi spa xác nhận.

2. Đổi và hủy lịch
- Bạn có thể đổi hoặc hủy online trước giờ hẹn theo thời hạn hiển thị trong mục Chính sách đặt lịch.
- Quá thời hạn, vui lòng gọi hotline để được hỗ trợ.

3. Đặt cọc
- Một số lịch hẹn cần đặt cọc để giữ chỗ. Tiền cọc được trừ vào hóa đơn khi bạn sử dụng dịch vụ.
- Việc hoàn cọc khi hủy lịch theo chính sách được spa thông báo tại thời điểm đặt.

4. Đến trễ và vắng mặt
- Đến trễ có thể làm rút ngắn thời gian liệu trình.
- Vắng mặt không báo trước nhiều lần có thể khiến tài khoản bị tạm ngừng đặt lịch online.

5. Trách nhiệm của khách hàng
Vui lòng thông báo cho kỹ thuật viên các vấn đề sức khỏe, dị ứng hoặc tình trạng da trước khi làm dịch vụ.

6. Thay đổi điều khoản
Sen Spa có thể cập nhật điều khoản này. Phiên bản mới có hiệu lực kể từ khi được đăng trên Mini App.' WHERE "privacyPolicy" = '';
