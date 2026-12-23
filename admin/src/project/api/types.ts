// Kiểu dữ liệu khớp prisma/schema.prisma của web.

export type BookingStatus = 'PENDING' | 'CONFIRMED' | 'COMPLETED' | 'CANCELLED' | 'NO_SHOW';
export type BookingSource = 'WEB' | 'MINIAPP' | 'ADMIN';
export type PaymentStatus =
  'NONE' | 'PENDING' | 'PAID' | 'REFUND_PENDING' | 'REFUNDED' | 'FORFEITED';
export type NotificationStatus = 'SENT' | 'MOCK' | 'FAILED';

export type Service = {
  id: string;
  slug: string;
  nameVi: string;
  nameEn: string;
  descVi: string;
  descEn: string;
  category: string;
  price: number;
  durationMin: number;
  imageUrl: string | null;
  active: boolean;
  sortOrder: number;
  resourceTypeId: string | null;
  /** Dịch vụ thêm: chỉ đặt kèm dịch vụ chính, cùng KTV, cùng khung giờ. */
  isAddon: boolean;
  /** Dịch vụ chính: các dịch vụ thêm được đặt kèm. */
  addonIds: string[];
  /** Dịch vụ thêm: các dịch vụ chính áp dụng. */
  mainIds: string[];
  createdAt: string;
  updatedAt: string;
};

export type ServiceInput = Omit<Service, 'id' | 'createdAt' | 'updatedAt'>;

export type Booking = {
  id: string;
  code: string;
  serviceId: string;
  service: Service;
  date: string;
  startTime: string;
  endTime: string;
  status: BookingStatus;
  customerName: string;
  phone: string;
  email: string | null;
  note: string | null;
  locale: string;
  source: BookingSource;
  zaloUserId: string | null;
  staffId: string | null;
  staff: Staff | null;
  resourceTypeId: string | null;
  customerId: string | null;
  depositAmount: number;
  paymentStatus: PaymentStatus;
  reminderSentAt: string | null;
  expiresAt: string | null;
  cancelReason: string | null;
  rescheduleCount: number;
  /** Tổng phút / tiền của các dịch vụ thêm (khung giờ = dịch vụ chính + addonMin). */
  addonMin: number;
  addonPrice: number;
  addons?: BookingAddon[];
  /** Liệu trình trả cho lịch này (dịch vụ chính đã trả trước). */
  customerPackageId: string | null;
  customerPackage?: Pick<CustomerPackage, 'id' | 'nameVi' | 'nameEn' | 'totalSessions'> | null;
  createdAt: string;
  updatedAt: string;
};

export type BookingAddon = { id: string; serviceId: string | null; nameVi: string; nameEn: string; price: number; durationMin: number };

export type BookingNotification = Omit<NotificationLog, 'booking'>;

/** GET /admin/bookings/:id — booking with its customer and ZNS log. */
export type BookingDetail = Booking & {
  customer: Customer | null;
  review: Review | null;
  notifications: BookingNotification[];
};

export type BookingCounts = { pending: number; refundPending: number; upcoming: number };

export type AvailabilitySlot = {
  start: string;
  end: string;
  available: boolean;
  remaining: number;
  staffIds: string[];
  past: boolean;
};

export type Availability = {
  date: string;
  closed: boolean;
  reason?: string;
  dayOffReason?: string | null;
  slots: AvailabilitySlot[];
  /** Active therapists who do this service. */
  staff: { id: string; name: string }[];
  /** false = spa has no active staff; the staff select is hidden. */
  staffTracked: boolean;
  service?: { id: string; durationMin: number; price: number };
};

export type ManualBookingInput = {
  serviceId: string;
  date: string;
  startTime: string;
  customerName: string;
  phone: string;
  note?: string;
  staffId?: string;
  addonIds?: string[];
  customerPackageId?: string;
};

export type StaffShift = { id?: string; weekday: number; start: string; end: string };
export type StaffTimeOff = {
  id: string;
  staffId: string;
  date: string;
  start: string | null;
  end: string | null;
  reason: string | null;
};

export type Staff = {
  id: string;
  name: string;
  avatarUrl: string | null;
  bio: string | null;
  active: boolean;
  sortOrder: number;
};

export type StaffDetail = Staff & {
  serviceIds: string[];
  shifts: StaffShift[];
  timeOff: StaffTimeOff[];
};

export type StaffInput = Omit<Staff, 'id'> & { serviceIds: string[]; shifts: StaffShift[] };

export type ResourceType = { id: string; name: string; quantity: number; serviceCount: number };

export type Settings = {
  id: number;
  openTime: string;
  closeTime: string;
  slotMinutes: number;
  capacity: number;
  bookingLeadMin: number;
  reminderHoursBefore: number;
  cancelLeadMin: number;
  spaName: string;
  hotline: string;
  address: string;
  bufferMin: number;
  maxAdvanceDays: number;
  autoConfirm: boolean;
  pendingExpireMin: number;
  noShowBlockThreshold: number;
  depositMode: 'NONE' | 'ALL' | 'NO_SHOW';
  depositType: 'FIXED' | 'PERCENT';
  depositValue: number;
  depositExpireMin: number;
  privacyPolicy: string;
  termsOfUse: string;
  /** Nhắc khách còn buổi mà chưa đặt lịch, sau số ngày này kể từ buổi gần nhất (0 = tắt). */
  packageRemindDays: number;
  packageNoShowUsesSession: boolean;
};

export type Customer = {
  id: string;
  phone: string;
  name: string;
  email: string | null;
  zaloUserId: string | null;
  note: string | null;
  visitCount: number;
  noShowCount: number;
  totalSpent: number;
  blocked: boolean;
  createdAt: string;
  updatedAt: string;
};

export type Review = { id: string; rating: number; comment: string | null; createdAt: string };

export type CustomerDetail = Customer & {
  bookings: (Booking & { review: Review | null })[];
  packages: CustomerPackage[];
};

// Liệu trình (gói buổi trả trước) ---------------------------------------

type PackageService = Pick<Service, 'id' | 'nameVi' | 'nameEn' | 'price'>;

/** Gói trong bảng giá. */
export type Package = {
  id: string;
  nameVi: string;
  nameEn: string;
  serviceId: string;
  service: PackageService;
  sessions: number;
  price: number;
  /** Số ngày hiệu lực kể từ ngày mua (0 = không giới hạn). */
  validDays: number;
  active: boolean;
  sortOrder: number;
  soldCount: number;
  createdAt: string;
  updatedAt: string;
};

export type PackageInput = Pick<
  Package,
  'nameVi' | 'nameEn' | 'serviceId' | 'sessions' | 'price' | 'validDays' | 'active' | 'sortOrder'
>;

export type PackageState = 'ACTIVE' | 'USED_UP' | 'EXPIRED' | 'CANCELLED';

/** Liệu trình khách đã mua, kèm số buổi tính sẵn. */
export type CustomerPackage = {
  id: string;
  customerId: string;
  customer: Pick<Customer, 'id' | 'name' | 'phone'>;
  packageId: string | null;
  serviceId: string;
  service: PackageService & { slug: string; durationMin: number };
  nameVi: string;
  nameEn: string;
  totalSessions: number;
  /** Số tiền khách đã trả. */
  price: number;
  /** Ngày cuối cùng còn dùng được (YYYY-MM-DD); null = không giới hạn. */
  expiresOn: string | null;
  cancelledAt: string | null;
  note: string | null;
  remindedAt: string | null;
  createdAt: string;
  updatedAt: string;
  used: number;
  /** Lịch đang mở sẽ trừ buổi khi hoàn thành. */
  booked: number;
  remaining: number;
  /** Còn đặt / trừ được. */
  available: number;
  state: PackageState;
};

export type PackageSession = {
  id: string;
  bookingId: string | null;
  note: string | null;
  createdAt: string;
  booking: Pick<Booking, 'code' | 'date' | 'startTime' | 'status'> | null;
};

export type CustomerPackageDetail = CustomerPackage & { sessions: PackageSession[] };

export type SellPackageInput = {
  packageId: string;
  phone: string;
  customerName: string;
  price?: number;
  usedSessions?: number;
  expiresOn?: string | null;
  note?: string;
};

export type ReportData = {
  from: string;
  to: string;
  totals: {
    bookings: number;
    completed: number;
    cancelled: number;
    noShow: number;
    revenue: number;
    noShowRate: number | null;
    cancelRate: number | null;
    utilization: number | null;
    bookedMinutes: number;
    availableMinutes: number;
    reviewCount: number;
    avgRating: number | null;
  };
  byDay: { date: string; bookings: number; revenue: number; utilization: number | null }[];
  byService: { serviceId: string; name: string; bookings: number; revenue: number }[];
  byStaff: {
    staffId: string;
    name: string;
    bookings: number;
    revenue: number;
    bookedMinutes: number;
    availableMinutes: number;
    utilization: number | null;
  }[];
  /** Liệu trình bán trong kỳ (lịch dùng liệu trình tính 0đ ở `revenue`). */
  packages: { sold: number; revenue: number };
  reviews: {
    id: string;
    rating: number;
    comment: string | null;
    createdAt: string;
    code: string;
    customerName: string;
    service: string;
    serviceId: string;
    staff: string | null;
    date: string;
  }[];
};

export type BusinessHours = {
  weekday: number;
  closed: boolean;
  openTime: string;
  closeTime: string;
  breakStart: string | null;
  breakEnd: string | null;
};

export type DayOff = { id: string; date: string; reason: string | null };

export type NotificationLog = {
  id: string;
  /** null với tin không gắn một lịch (nhắc liệu trình). */
  bookingId: string | null;
  booking: Booking | null;
  customerId: string | null;
  customer?: Pick<Customer, 'id' | 'name' | 'phone'> | null;
  channel: string;
  type: 'CREATED' | 'CONFIRM' | 'REMIND' | 'CANCEL' | 'RESCHEDULE' | 'REVIEW' | 'PACKAGE_REMIND';
  status: NotificationStatus;
  templateId: string | null;
  payload: string;
  response: string | null;
  createdAt: string;
};

export type Paged<T> = { items: T[]; total: number };

export type DashboardData = {
  today: string;
  znsMode: 'mock' | 'live';
  stats: {
    todayBookings: number;
    pending: number;
    upcoming: number;
    znsFailed: number;
    refundPending: number;
  };
  todays: Booking[];
  last7: { date: string; bookings: number; revenue: number }[];
};

export type BookingFilters = {
  date?: string;
  from?: string;
  to?: string;
  staffId?: string;
  status?: BookingStatus | '';
  source?: BookingSource | '';
  paymentStatus?: PaymentStatus | '';
  q?: string;
  page: number;
  pageSize: number;
};
