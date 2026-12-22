export type Lang = "vi" | "en";
const dict = {
  vi: {
    home: "Trang chủ", services: "Dịch vụ", book: "Đặt lịch", mine: "Lịch của tôi",
    heroTag: "Ưu đãi tháng này", heroTitle: "Thư giãn trọn vẹn giữa lòng Sài Gòn", heroLede: "Giảm 10% combo thư giãn trọn gói khi đặt qua Mini App.",
    bookNow: "Đặt lịch ngay", followOA: "Quan tâm OA để nhận ưu đãi", featured: "Dịch vụ nổi bật", seeAll: "Xem tất cả",
    min: "phút", all: "Tất cả", bookThis: "Đặt dịch vụ này",
    step1: "Dịch vụ", step2: "Ngày & giờ", step3: "Xác nhận", pickDate: "Chọn ngày", pickTime: "Chọn giờ", noSlots: "Ngày này đã kín hoặc spa nghỉ.",
    yourInfo: "Thông tin của bạn", name: "Họ và tên", phone: "Số điện thoại", note: "Ghi chú", notePh: "Đi 2 người, xin KTV nữ…",
    getFromZalo: "Lấy từ Zalo", zaloExplain: "Dùng SĐT Zalo để nhận tin xác nhận và nhắc lịch.",
    confirm: "Xác nhận đặt lịch", summary: "Tóm tắt", total: "Tạm tính", next: "Tiếp tục",
    errPhone: "SĐT cần 10 số, bắt đầu bằng 0.", errName: "Vui lòng nhập tên.", slotTaken: "Giờ này vừa có người đặt, chọn giờ khác.", errGeneric: "Không đặt được, thử lại.",
    successTitle: "Đặt lịch thành công", successLede: "Lễ tân sẽ xác nhận sớm. Tin xác nhận và nhắc lịch gửi qua Zalo.", yourCode: "Mã đặt lịch", viewMine: "Xem lịch của tôi",
    upcoming: "Sắp tới", past: "Đã qua", noBookings: "Bạn chưa có lịch nào.", cancel: "Hủy lịch", cancelQ: "Hủy lịch này? Spa sẽ gửi tin báo hủy.", keep: "Giữ lại", tooLate: "Đã quá hạn, vui lòng gọi hotline.",
    blocked: "Số điện thoại này cần liên hệ spa để đặt lịch, vui lòng gọi hotline.",
    pickStaff: "Chọn kỹ thuật viên", anyStaff: "Ai cũng được",
    reschedule: "Đổi lịch", rescheduleConfirm: "Xác nhận đổi", rescheduled: "Đã đổi lịch", rescheduleLimit: "Lịch này đã đổi tối đa số lần, vui lòng gọi hotline.",
    hotline: "Hotline", address: "Địa chỉ", hours: "Giờ mở cửa",
    status: { PENDING: "Chờ xác nhận", CONFIRMED: "Đã xác nhận", COMPLETED: "Hoàn thành", CANCELLED: "Đã hủy", NO_SHOW: "Không đến" } as Record<string, string>,
    category: { massage: "Massage", facial: "Chăm sóc da", hair: "Gội đầu dưỡng sinh", body: "Chăm sóc cơ thể", nail: "Nail", combo: "Combo" } as Record<string, string>,
    dow: ["CN", "T2", "T3", "T4", "T5", "T6", "T7"],
  },
  en: {
    home: "Home", services: "Services", book: "Book", mine: "My bookings",
    heroTag: "This month", heroTitle: "A calm hour in the heart of Saigon", heroLede: "10% off the full relaxation combo when booked in the Mini App.",
    bookNow: "Book now", followOA: "Follow OA for offers", featured: "Popular treatments", seeAll: "See all",
    min: "min", all: "All", bookThis: "Book this treatment",
    step1: "Treatment", step2: "Date & time", step3: "Confirm", pickDate: "Pick a date", pickTime: "Pick a time", noSlots: "Full or closed on this day.",
    yourInfo: "Your details", name: "Full name", phone: "Phone", note: "Notes", notePh: "Two people, female therapist…",
    getFromZalo: "Use Zalo profile", zaloExplain: "Your Zalo phone receives confirmation and reminders.",
    confirm: "Confirm booking", summary: "Summary", total: "Estimated total", next: "Continue",
    errPhone: "Phone must be 10 digits starting with 0.", errName: "Please enter your name.", slotTaken: "That slot was just taken, pick another.", errGeneric: "Could not book, try again.",
    successTitle: "Booking received", successLede: "Reception will confirm shortly. Confirmation and reminders arrive on Zalo.", yourCode: "Booking code", viewMine: "View my bookings",
    upcoming: "Upcoming", past: "Past", noBookings: "No bookings yet.", cancel: "Cancel booking", cancelQ: "Cancel this booking? The spa will notify you.", keep: "Keep", tooLate: "Too late to change online, please call the hotline.",
    blocked: "Please call the spa to book with this phone number.",
    pickStaff: "Choose a therapist", anyStaff: "Anyone",
    reschedule: "Reschedule", rescheduleConfirm: "Confirm new time", rescheduled: "Booking moved", rescheduleLimit: "Rescheduled too many times, please call the hotline.",
    hotline: "Hotline", address: "Address", hours: "Hours",
    status: { PENDING: "Pending", CONFIRMED: "Confirmed", COMPLETED: "Completed", CANCELLED: "Cancelled", NO_SHOW: "No-show" } as Record<string, string>,
    category: { massage: "Massage", facial: "Facial", hair: "Head spa", body: "Body care", nail: "Nails", combo: "Combos" } as Record<string, string>,
    dow: ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"],
  },
};
export type Dict = typeof dict.vi;
export const t = (lang: Lang): Dict => dict[lang];
export const vnd = (n: number) => `${n.toLocaleString("vi-VN")}đ`;
export const dateLabel = (d: string, lang: Lang) => { const [y, m, dd] = d.split("-"); const dow = dict[lang].dow[new Date(`${d}T00:00:00+07:00`).getUTCDay()]; return `${dow}, ${dd}/${m}/${y}`; };
