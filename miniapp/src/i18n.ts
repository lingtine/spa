export type Lang = "vi" | "en";
const vi = {
  home: "Trang chủ", services: "Dịch vụ", book: "Đặt lịch", mine: "Lịch hẹn",
  heroTag: "Chào mừng bạn", heroTitle: "Thư giãn trọn vẹn giữa lòng Sài Gòn", heroLede: "Chọn dịch vụ, giờ hẹn chỉ vài chạm. Tin xác nhận và nhắc lịch gửi qua Zalo.",
  bookNow: "Đặt lịch ngay", followOA: "Quan tâm OA để nhận nhắc lịch", featured: "Dịch vụ nổi bật", profile: "Cá nhân", addonsTitle: "Thêm dịch vụ", addonsHint: "Không bắt buộc · KTV làm luôn trong buổi, cộng thời gian và giá.", addonsLabel: "Dịch vụ thêm", grandTotal: "Tổng cộng", addonsAvail: "Có thể thêm khi đặt", errAddon: "Một dịch vụ thêm không còn áp dụng, vui lòng chọn lại.", viewCalendar: "Lịch", viewList: "Danh sách", noBookingsDay: "Không có lịch hẹn ngày này.", monthLabel: "Tháng {m}, {y}", account: "Tài khoản", editProfile: "Chỉnh sửa thông tin", email: "Email", birthday: "Ngày sinh", gender: "Giới tính", genderF: "Nữ", genderM: "Nam", genderO: "Khác", save: "Lưu thông tin", saved: "Đã lưu thông tin", errEmail: "Email chưa đúng định dạng.", errBirthday: "Ngày sinh chưa hợp lệ.", phoneTaken: "Số điện thoại này đã gắn với một tài khoản khác. Gọi hotline để spa hỗ trợ.", policies: "Chính sách", privacy: "Chính sách bảo mật", terms: "Điều khoản sử dụng", policyEmpty: "Nội dung đang được cập nhật.", notSet: "Chưa cập nhật", signInFirst: "Đăng nhập để cập nhật thông tin của bạn.", directions: "Chỉ đường", signIn: "Đăng nhập bằng Zalo", signInLede: "Xem lịch hẹn của bạn và điền sẵn tên, số điện thoại khi đặt.", guest: "Khách", contact: "Liên hệ & ghé thăm", weekHours: "Giờ mở cửa", prefs: "Cài đặt", language: "Ngôn ngữ", policy: "Chính sách đặt lịch", policyCancel: "Đổi hoặc hủy online trước giờ hẹn ít nhất {lead}.", policyReschedule: "Mỗi lịch được đổi online tối đa {n} lần.", policyDeposit: "Đặt cọc {value} khi đặt, giữ chỗ trong {min} phút.", policyNoDeposit: "Không cần đặt cọc khi đặt lịch.", newBooking: "Đặt lịch mới", version: "Phiên bản", hoursUnit: "giờ", minUnit: "phút", followOAShort: "Quan tâm OA", browse: "Chọn theo nhóm", callSpa: "Gọi spa", aboutService: "Về liệu trình", visitUs: "Ghé Sen Spa", seeAll: "Xem tất cả",
  min: "phút", all: "Tất cả", bookThis: "Đặt dịch vụ này", price: "Giá", duration: "Thời lượng",
  step1: "Dịch vụ", step2: "Ngày & giờ", step3: "Xác nhận", pickDate: "Chọn ngày", pickTime: "Chọn giờ", noSlots: "Ngày này đã kín hoặc spa nghỉ.", dayClosed: "Nghỉ",
  yourInfo: "Thông tin của bạn", name: "Họ và tên", phone: "Số điện thoại", phonePh: "VD: 0912 345 678", note: "Ghi chú", notePh: "Đi 2 người, xin KTV nữ…",
  getFromZalo: "Lấy từ Zalo", zaloExplain: "Dùng SĐT Zalo để nhận tin xác nhận và nhắc lịch.",
  phoneManual: "Bạn có thể nhập SĐT thủ công.", zaloTokenFail: "Không lấy được thông tin Zalo.", zaloAuthFail: "Không đăng nhập được Zalo, thử lại sau.",
  confirm: "Xác nhận đặt lịch", summary: "Tóm tắt", total: "Tạm tính", next: "Tiếp tục",
  depositRow: "Cọc {amount} để giữ chỗ, giữ trong {min} phút", depositMaybe: "Một số trường hợp (VD: từng lỡ hẹn) cần đặt cọc để giữ chỗ.", confirmDeposit: "Đặt cọc & giữ chỗ · {amount}",
  errPhone: "SĐT cần 10 số, bắt đầu bằng 0.", errName: "Vui lòng nhập tên (ít nhất 2 ký tự).", slotTaken: "Giờ này vừa có người đặt, chọn giờ khác.", errGeneric: "Không thực hiện được, thử lại.",
  errPast: "Giờ này đã qua, vui lòng chọn giờ khác.", errTooFar: "Chỉ nhận đặt trước tối đa {days} ngày, chọn ngày gần hơn.", errDayOff: "Spa nghỉ ngày này, chọn ngày khác.",
  errRate: "Bạn thao tác quá nhiều lần, vui lòng thử lại sau ít phút.", errValidation: "Vui lòng kiểm tra lại thông tin.", errNetwork: "Mất kết nối, kiểm tra mạng rồi thử lại.",
  errInvalidState: "Lịch này không còn đổi/hủy được.", errNotFound: "Không tìm thấy lịch.",
  successTitle: "Đặt lịch thành công", successLede: "Lễ tân sẽ xác nhận sớm. Tin xác nhận và nhắc lịch gửi qua Zalo.", yourCode: "Mã đặt lịch", viewMine: "Xem lịch của tôi",
  checkingPayment: "Đang kiểm tra thanh toán…", paidTitle: "Đã nhận cọc", paidLede: "Đã nhận cọc {amount}, lịch đã giữ.",
  holdLeft: "Giữ chỗ còn {time}", expiredTitle: "Hết thời gian giữ chỗ", cancelledTitle: "Lịch đã hủy", cancelledLede: "Lịch này đã bị hủy. Bạn có thể đặt lại giờ khác.", bookAgain: "Đặt lại",
  confirmedTitle: "Đã xác nhận", confirmedLede: "Lịch của bạn đã được xác nhận. Nhắc lịch sẽ gửi qua Zalo.",
  pendingTitle: "Chờ lễ tân xác nhận", pendingExpiry: "Nếu chưa được xác nhận trước {time}, lịch sẽ tự hủy.", refresh: "Cập nhật trạng thái",
  upcoming: "Sắp tới", past: "Đã qua", noBookings: "Bạn chưa có lịch nào.", cancel: "Hủy lịch", cancelQ: "Hủy lịch này? Spa sẽ gửi tin báo hủy.", cancelQPaid: "Hủy lịch này? Tiền cọc {amount} sẽ được spa liên hệ hoàn theo chính sách.", keep: "Giữ lại",
  tooLate: "Đã quá hạn đổi/hủy online, vui lòng gọi hotline.",
  cutoff: "Đổi/hủy online trước {time}", reschedulesLeft: "Còn {n} lần đổi", limitReached: "Hết lượt đổi online, gọi hotline để đổi lịch:", cutoffPassed: "Đã quá hạn đổi/hủy online, gọi hotline:",
  loginFailed: "Không đăng nhập được bằng Zalo", loginFailedLede: "Thử lại, hoặc tra lịch bằng mã đặt lịch và SĐT.", retry: "Thử lại",
  lookupTitle: "Tra lịch bằng mã", lookupBtn: "Tra cứu", lookupNotFound: "Không tìm thấy lịch với mã và SĐT này.",
  blocked: "Số điện thoại này cần liên hệ spa để đặt lịch, vui lòng gọi hotline.", callHotline: "Gọi {hotline}",
  deposit: "Tiền cọc", payDeposit: "Thanh toán cọc", depositTitle: "Giữ chỗ, chờ đặt cọc", depositLede: "Đặt cọc {amount} để xác nhận lịch. Quá giờ, chỗ sẽ được nhả.", depositExpired: "Đã hết thời gian giữ chỗ, vui lòng đặt lại.",
  payment: { NONE: "Không", PENDING: "Chờ thanh toán", PAID: "Đã cọc", REFUND_PENDING: "Chờ hoàn cọc", REFUNDED: "Đã hoàn cọc", FORFEITED: "Không hoàn" } as Record<string, string>,
  pickStaff: "Chọn kỹ thuật viên", anyStaff: "Ai cũng được", keepStaff: "Giữ KTV {name}", anyStaffToggle: "KTV nào cũng được",
  reschedule: "Đổi lịch", rescheduleConfirm: "Xác nhận đổi", rescheduled: "Đã đổi lịch", staffChanged: "KTV mới: {name}", rescheduleLimit: "Lịch này đã đổi tối đa số lần, vui lòng gọi hotline.",
  hotline: "Hotline", address: "Địa chỉ", hours: "Giờ mở cửa", today: "Hôm nay", closedToday: "Hôm nay nghỉ", breakTime: "nghỉ {start}–{end}",
  loadError: "Không tải được dữ liệu. Kiểm tra mạng và thử lại.", noServices: "Chưa có dịch vụ nào.",
  serviceNotFound: "Không tìm thấy dịch vụ", serviceNotFoundLede: "Dịch vụ này có thể đã ngừng hoặc đổi tên.", otherServices: "Xem dịch vụ khác",
  status: { PENDING: "Chờ xác nhận", CONFIRMED: "Đã xác nhận", COMPLETED: "Hoàn thành", CANCELLED: "Đã hủy", NO_SHOW: "Không đến" } as Record<string, string>,
  category: { massage: "Massage", facial: "Chăm sóc da", hair: "Gội đầu dưỡng sinh", body: "Chăm sóc cơ thể", nail: "Nail", combo: "Combo" } as Record<string, string>,
  courses: "Liệu trình của tôi", coursesEmpty: "Bạn chưa có liệu trình nào. Hỏi lễ tân về các gói nhiều buổi để tiết kiệm hơn.", coursesLeft: "Còn {n} buổi", coursesNoneLeft: "Đã dùng hết các buổi",
  coursesNeedPhone: "Liệu trình gắn với số điện thoại của bạn. Cho phép dùng số điện thoại Zalo để xem và đặt lịch bằng liệu trình đã mua.", coursesNeedPhoneShort: "Xác nhận SĐT Zalo để xem",
  courseUsed: "Đã dùng {used}/{total} buổi", courseBooked: "{n} buổi đã đặt lịch", courseExpires: "Hạn dùng {date}", courseNoExpiry: "Không giới hạn thời gian", courseBookNext: "Đặt buổi tiếp theo · còn {n} buổi",
  courseUse: "Dùng liệu trình đã mua", courseAvailable: "còn {n} buổi", coursePrepaid: "Đã trả trước", errCourse: "Liệu trình không dùng được cho lịch này (khác số điện thoại hoặc vừa hết buổi). Bạn vẫn có thể đặt và thanh toán như thường.",
  courseState: { ACTIVE: "Đang dùng", USED_UP: "Đã hết buổi", EXPIRED: "Hết hạn", CANCELLED: "Đã hủy" } as Record<string, string>,
  dow: ["CN", "T2", "T3", "T4", "T5", "T6", "T7"],
  dowLong: ["Chủ nhật", "Thứ Hai", "Thứ Ba", "Thứ Tư", "Thứ Năm", "Thứ Sáu", "Thứ Bảy"], closed: "Nghỉ",
};
export type Dict = typeof vi;
const en: Dict = {
  home: "Home", services: "Services", book: "Book", mine: "Bookings",
  heroTag: "Welcome", heroTitle: "A calm hour in the heart of Saigon", heroLede: "Pick a treatment and a time in a few taps. Confirmation and reminders arrive on Zalo.",
  bookNow: "Book now", followOA: "Follow OA for reminders", featured: "Popular treatments", profile: "Profile", addonsTitle: "Add extras", addonsHint: "Optional · done in the same visit, time and price added.", addonsLabel: "Add-ons", grandTotal: "Total", addonsAvail: "Add-ons available", errAddon: "An add-on no longer applies, please choose again.", viewCalendar: "Calendar", viewList: "List", noBookingsDay: "No bookings on this day.", monthLabel: "{month} {y}", account: "Account", editProfile: "Edit details", email: "Email", birthday: "Date of birth", gender: "Gender", genderF: "Female", genderM: "Male", genderO: "Other", save: "Save details", saved: "Details saved", errEmail: "Please enter a valid email.", errBirthday: "Please enter a valid date of birth.", phoneTaken: "This phone is linked to another account. Call the hotline for help.", policies: "Policies", privacy: "Privacy policy", terms: "Terms of use", policyEmpty: "This page is being updated.", notSet: "Not set", signInFirst: "Sign in to update your details.", directions: "Directions", signIn: "Sign in with Zalo", signInLede: "See your bookings and prefill your name and phone when booking.", guest: "Guest", contact: "Contact & visit", weekHours: "Opening hours", prefs: "Settings", language: "Language", policy: "Booking policy", policyCancel: "Change or cancel online at least {lead} before your visit.", policyReschedule: "Each booking can be rescheduled online up to {n} times.", policyDeposit: "A {value} deposit holds your slot for {min} minutes.", policyNoDeposit: "No deposit needed to book.", newBooking: "New booking", version: "Version", hoursUnit: "h", minUnit: "min", followOAShort: "Follow OA", browse: "Browse by type", callSpa: "Call us", aboutService: "About this treatment", visitUs: "Visit us", seeAll: "See all",
  min: "min", all: "All", bookThis: "Book this treatment", price: "Price", duration: "Duration",
  step1: "Treatment", step2: "Date & time", step3: "Confirm", pickDate: "Pick a date", pickTime: "Pick a time", noSlots: "Full or closed on this day.", dayClosed: "Closed",
  yourInfo: "Your details", name: "Full name", phone: "Phone", phonePh: "e.g. 0912 345 678", note: "Notes", notePh: "Two people, female therapist…",
  getFromZalo: "Use Zalo profile", zaloExplain: "Your Zalo phone receives confirmation and reminders.",
  phoneManual: "You can type your phone number instead.", zaloTokenFail: "Could not get your Zalo info.", zaloAuthFail: "Could not sign in with Zalo, try again later.",
  confirm: "Confirm booking", summary: "Summary", total: "Estimated total", next: "Continue",
  depositRow: "{amount} deposit holds your slot for {min} minutes", depositMaybe: "Some bookings (e.g. after a missed visit) need a deposit to hold the slot.", confirmDeposit: "Pay deposit & hold · {amount}",
  errPhone: "Phone must be 10 digits starting with 0.", errName: "Please enter your name (2+ characters).", slotTaken: "That slot was just taken, pick another.", errGeneric: "Something went wrong, try again.",
  errPast: "That time has passed, pick another.", errTooFar: "Bookings open up to {days} days ahead, pick an earlier date.", errDayOff: "The spa is closed that day, pick another.",
  errRate: "Too many attempts, please try again in a few minutes.", errValidation: "Please check your details.", errNetwork: "No connection, check your network and retry.",
  errInvalidState: "This booking can no longer be changed.", errNotFound: "Booking not found.",
  successTitle: "Booking received", successLede: "Reception will confirm shortly. Confirmation and reminders arrive on Zalo.", yourCode: "Booking code", viewMine: "View my bookings",
  checkingPayment: "Checking payment…", paidTitle: "Deposit received", paidLede: "We received your {amount} deposit, your slot is held.",
  holdLeft: "Slot held for {time}", expiredTitle: "Hold expired", cancelledTitle: "Booking cancelled", cancelledLede: "This booking was cancelled. You can book another time.", bookAgain: "Book again",
  confirmedTitle: "Confirmed", confirmedLede: "Your booking is confirmed. Reminders arrive on Zalo.",
  pendingTitle: "Waiting for reception", pendingExpiry: "If not confirmed by {time}, the booking is cancelled automatically.", refresh: "Refresh status",
  upcoming: "Upcoming", past: "Past", noBookings: "No bookings yet.", cancel: "Cancel booking", cancelQ: "Cancel this booking? The spa will notify you.", cancelQPaid: "Cancel this booking? The spa will contact you about refunding the {amount} deposit per its policy.", keep: "Keep",
  tooLate: "Too late to change online, please call the hotline.",
  cutoff: "Change or cancel online before {time}", reschedulesLeft: "{n} reschedule(s) left", limitReached: "No online reschedules left, call the hotline:", cutoffPassed: "Too late to change online, call the hotline:",
  loginFailed: "Could not sign in with Zalo", loginFailedLede: "Retry, or look up a booking by code and phone.", retry: "Retry",
  lookupTitle: "Find a booking by code", lookupBtn: "Look up", lookupNotFound: "No booking with this code and phone.",
  blocked: "Please call the spa to book with this phone number.", callHotline: "Call {hotline}",
  deposit: "Deposit", payDeposit: "Pay deposit", depositTitle: "Slot held, deposit due", depositLede: "Pay the {amount} deposit to confirm. After the hold the slot is released.", depositExpired: "The hold has expired, please book again.",
  payment: { NONE: "None", PENDING: "Awaiting payment", PAID: "Paid", REFUND_PENDING: "Refund pending", REFUNDED: "Refunded", FORFEITED: "Kept" },
  pickStaff: "Choose a therapist", anyStaff: "Anyone", keepStaff: "Keep {name}", anyStaffToggle: "Any therapist",
  reschedule: "Reschedule", rescheduleConfirm: "Confirm new time", rescheduled: "Booking moved", staffChanged: "New therapist: {name}", rescheduleLimit: "Rescheduled too many times, please call the hotline.",
  hotline: "Hotline", address: "Address", hours: "Hours", today: "Today", closedToday: "Closed today", breakTime: "break {start}–{end}",
  loadError: "Could not load. Check your connection and retry.", noServices: "No treatments yet.",
  serviceNotFound: "Treatment not found", serviceNotFoundLede: "It may have been discontinued or renamed.", otherServices: "See other treatments",
  status: { PENDING: "Pending", CONFIRMED: "Confirmed", COMPLETED: "Completed", CANCELLED: "Cancelled", NO_SHOW: "No-show" },
  category: { massage: "Massage", facial: "Facial", hair: "Head spa", body: "Body care", nail: "Nails", combo: "Combos" },
  courses: "My treatment courses", coursesEmpty: "You have no course yet. Ask reception about multi-session courses to save more.", coursesLeft: "{n} sessions left", coursesNoneLeft: "All sessions used",
  coursesNeedPhone: "Courses belong to your phone number. Share your Zalo phone number to see them and book with the sessions you bought.", coursesNeedPhoneShort: "Confirm your Zalo phone to view",
  courseUsed: "{used}/{total} sessions used", courseBooked: "{n} booked", courseExpires: "Valid until {date}", courseNoExpiry: "No expiry", courseBookNext: "Book the next session · {n} left",
  courseUse: "Use my prepaid course", courseAvailable: "{n} sessions left", coursePrepaid: "Prepaid", errCourse: "The course cannot pay for this booking (another phone number, or its last session was just booked). You can still book and pay as usual.",
  courseState: { ACTIVE: "Active", USED_UP: "Used up", EXPIRED: "Expired", CANCELLED: "Cancelled" },
  dow: ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"],
  dowLong: ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"], closed: "Closed",
};
const dict: Record<Lang, Dict> = { vi, en };
export const t = (lang: Lang): Dict => dict[lang];
/** Fill {placeholders}. */
export const fmt = (s: string, vars: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m));
export const vnd = (n: number) => `${n.toLocaleString("vi-VN")}đ`;
export const dateLabel = (d: string, lang: Lang) => { const [y, m, dd] = d.split("-"); const dow = dict[lang].dow[new Date(`${d}T00:00:00Z`).getUTCDay()]; return `${dow}, ${dd}/${m}/${y}`; };

/** User-facing text for an API error body/status. */
export function errorText(tr: Dict, status: number, code: string | undefined, extra: { maxAdvanceDays?: number } = {}): string {
  if (status === 0) return tr.errNetwork;
  if (status === 429 || code === "rate_limited") return tr.errRate;
  switch (code) {
    case "SLOT_TAKEN": return tr.slotTaken;
    case "PAST": return tr.errPast;
    case "TOO_FAR": return fmt(tr.errTooFar, { days: extra.maxAdvanceDays ?? "" });
    case "DAY_OFF": return tr.errDayOff;
    case "TOO_LATE": return tr.tooLate;
    case "RESCHEDULE_LIMIT": return tr.rescheduleLimit;
    case "INVALID_STATE": return tr.errInvalidState;
    case "BLOCKED": return tr.blocked;
    case "NOT_FOUND": return tr.errNotFound;
    case "validation": return tr.errValidation;
  }
  return tr.errGeneric;
}
