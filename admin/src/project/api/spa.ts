import axios from 'src/lib/axios';

import { endpoints } from './endpoints';

import type {
  Paged,
  DayOff,
  Booking,
  Service,
  Settings,
  ServiceInput,
  DashboardData,
  BookingStatus,
  BookingFilters,
  BusinessHours,
  PaymentStatus,
  StaffDetail,
  StaffInput,
  StaffTimeOff,
  ResourceType,
  Customer,
  CustomerDetail,
  ReportData,
  NotificationLog,
  NotificationStatus,
  ManualBookingInput,
  BookingDetail,
  BookingCounts,
  Availability,
  Package,
  PackageInput,
  CustomerPackage,
  CustomerPackageDetail,
  SellPackageInput,
} from './types';

// ----------------------------------------------------------------------

export const spaApi = {
  dashboard: () => axios.get<DashboardData>(endpoints.dashboard).then((r) => r.data),

  bookings: {
    list: (filters: BookingFilters) =>
      axios
        .get<Paged<Booking> & { date: string }>(endpoints.bookings.list, { params: filters })
        .then((r) => r.data),
    get: (id: string) =>
      axios
        .get<{ booking: BookingDetail }>(endpoints.bookings.byId(id))
        .then((r) => r.data.booking),
    counts: (params: { staffId?: string; serviceId?: string; date?: string } = {}) =>
      axios.get<BookingCounts>(endpoints.bookings.counts, { params }).then((r) => r.data),
    create: (input: ManualBookingInput) =>
      axios.post<{ booking: Booking }>(endpoints.bookings.list, input).then((r) => r.data.booking),
    setStatus: (
      id: string,
      status: BookingStatus,
      opts: { notify?: boolean; reason?: string } = {}
    ) =>
      axios
        .patch<{ booking: Booking }>(endpoints.bookings.byId(id), { status, ...opts })
        .then((r) => r.data.booking),
    settleDeposit: (id: string, paymentStatus: Extract<PaymentStatus, 'REFUNDED' | 'FORFEITED'>) =>
      axios
        .patch<{ booking: Booking }>(endpoints.bookings.byId(id), { paymentStatus })
        .then((r) => r.data.booking),
    /** Trừ lịch vào liệu trình của khách, hoặc gỡ khỏi liệu trình (null). */
    setPackage: (id: string, customerPackageId: string | null) =>
      axios
        .patch<{ booking: Booking }>(endpoints.bookings.byId(id), { customerPackageId })
        .then((r) => r.data.booking),
    reschedule: (id: string, date: string, startTime: string, staffId?: string) =>
      axios
        .patch<{ booking: Booking }>(endpoints.bookings.byId(id), { date, startTime, staffId })
        .then((r) => r.data.booking),
  },

  availability: (params: {
    date: string;
    serviceId: string;
    staffId?: string;
    excludeBookingId?: string;
    /** Dịch vụ thêm (id, ngăn cách bằng dấu phẩy). */
    addons?: string;
  }) => axios.get<Availability>(endpoints.availability, { params }).then((r) => r.data),

  services: {
    list: () => axios.get<{ items: Service[] }>(endpoints.services.list).then((r) => r.data.items),
    create: (input: ServiceInput) =>
      axios.post<{ service: Service }>(endpoints.services.list, input).then((r) => r.data.service),
    update: (id: string, input: Partial<ServiceInput>) =>
      axios
        .patch<{ service: Service }>(endpoints.services.byId(id), input)
        .then((r) => r.data.service),
  },

  settings: {
    get: () => axios.get<{ settings: Settings }>(endpoints.settings).then((r) => r.data.settings),
    update: (input: Partial<Omit<Settings, 'id'>>) =>
      axios.put<{ settings: Settings }>(endpoints.settings, input).then((r) => r.data.settings),
  },

  staff: {
    list: () => axios.get<{ items: StaffDetail[] }>(endpoints.staff.list).then((r) => r.data.items),
    create: (input: StaffInput) =>
      axios.post<{ staff: StaffDetail }>(endpoints.staff.list, input).then((r) => r.data.staff),
    update: (id: string, input: Partial<StaffInput>) =>
      axios
        .patch<{ staff: StaffDetail }>(endpoints.staff.byId(id), input)
        .then((r) => r.data.staff),
    addTimeOff: (
      id: string,
      input: { date: string; start?: string | null; end?: string | null; reason?: string }
    ) =>
      axios
        .post<{ timeOff: StaffTimeOff }>(endpoints.staff.timeOff(id), input)
        .then((r) => r.data.timeOff),
    removeTimeOff: (id: string) => axios.delete(endpoints.staff.timeOffById(id)),
  },

  customers: {
    list: (params: { q?: string; filter?: string; page: number; pageSize: number }) =>
      axios.get<Paged<Customer>>(endpoints.customers.list, { params }).then((r) => r.data),
    get: (id: string) =>
      axios
        .get<{ customer: CustomerDetail }>(endpoints.customers.byId(id))
        .then((r) => r.data.customer),
    update: (id: string, input: Partial<Pick<Customer, 'name' | 'email' | 'note' | 'blocked'>>) =>
      axios
        .patch<{ customer: Customer }>(endpoints.customers.byId(id), input)
        .then((r) => r.data.customer),
  },

  packages: {
    list: () => axios.get<{ items: Package[] }>(endpoints.packages.list).then((r) => r.data.items),
    create: (input: PackageInput) =>
      axios.post<{ package: Package }>(endpoints.packages.list, input).then((r) => r.data.package),
    update: (id: string, input: Partial<PackageInput>) =>
      axios
        .patch<{ package: Package }>(endpoints.packages.byId(id), input)
        .then((r) => r.data.package),
  },

  customerPackages: {
    list: (params: {
      customerId?: string;
      phone?: string;
      serviceId?: string;
      status?: 'open' | 'closed' | '';
      /** '1' = chỉ liệu trình còn buổi đặt được. */
      usable?: '1';
      q?: string;
      page?: number;
      pageSize?: number;
    }) =>
      axios.get<Paged<CustomerPackage>>(endpoints.customerPackages.list, { params }).then((r) => r.data),
    get: (id: string) =>
      axios
        .get<{ customerPackage: CustomerPackageDetail }>(endpoints.customerPackages.byId(id))
        .then((r) => r.data.customerPackage),
    sell: (input: SellPackageInput) =>
      axios
        .post<{ customerPackage: CustomerPackageDetail }>(endpoints.customerPackages.list, input)
        .then((r) => r.data.customerPackage),
    update: (id: string, input: { expiresOn?: string | null; note?: string | null; cancelled?: boolean }) =>
      axios
        .patch<{ customerPackage: CustomerPackageDetail }>(endpoints.customerPackages.byId(id), input)
        .then((r) => r.data.customerPackage),
    /** Trừ tay một buổi (khách đến không đặt lịch). */
    deduct: (id: string, note?: string) =>
      axios
        .post<{ customerPackage: CustomerPackageDetail }>(endpoints.customerPackages.sessions(id), { note })
        .then((r) => r.data.customerPackage),
    /** Hoàn lại một buổi đã trừ. */
    restore: (sessionId: string) =>
      axios
        .delete<{ customerPackage: CustomerPackageDetail }>(endpoints.customerPackages.sessionById(sessionId))
        .then((r) => r.data.customerPackage),
  },

  reports: (from: string, to: string) =>
    axios.get<ReportData>(endpoints.reports, { params: { from, to } }).then((r) => r.data),

  resources: {
    list: () =>
      axios.get<{ items: ResourceType[] }>(endpoints.resources.list).then((r) => r.data.items),
    create: (input: { name: string; quantity: number }) =>
      axios
        .post<{ resource: ResourceType }>(endpoints.resources.list, input)
        .then((r) => r.data.resource),
    update: (id: string, input: { name?: string; quantity?: number }) =>
      axios
        .patch<{ resource: ResourceType }>(endpoints.resources.byId(id), input)
        .then((r) => r.data.resource),
    remove: (id: string) => axios.delete(endpoints.resources.byId(id)),
  },

  businessHours: {
    list: () =>
      axios.get<{ items: BusinessHours[] }>(endpoints.businessHours).then((r) => r.data.items),
    update: (items: BusinessHours[]) =>
      axios
        .put<{ items: BusinessHours[] }>(endpoints.businessHours, items)
        .then((r) => r.data.items),
  },

  dayOffs: {
    list: () => axios.get<{ items: DayOff[] }>(endpoints.dayOffs.list).then((r) => r.data.items),
    add: (date: string, reason: string) =>
      axios
        .post<{ dayOff: DayOff; bookingCount: number }>(endpoints.dayOffs.list, { date, reason })
        .then((r) => r.data),
    remove: (id: string) => axios.delete(endpoints.dayOffs.byId(id)),
  },

  notifications: {
    list: (params: { status?: NotificationStatus | ''; page: number; pageSize: number }) =>
      axios
        .get<Paged<NotificationLog> & { znsMode: 'mock' | 'live' }>(endpoints.notifications.list, {
          params,
        })
        .then((r) => r.data),
    resend: (id: string) =>
      axios
        .post<{
          ok: boolean;
          notification: { id: string; status: NotificationStatus; response: string | null };
        }>(endpoints.notifications.resend(id))
        .then((r) => r.data),
    runReminders: () =>
      axios.post<{ checked: number; sent: number }>(endpoints.reminders).then((r) => r.data),
  },
};
