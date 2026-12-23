export function publicBooking(b: { code: string; serviceId: string; rescheduleCount: number; depositAmount: number; paymentStatus: string; expiresAt: Date | null; staff?: { id: string; name: string } | null; date: string; startTime: string; endTime: string; status: string; customerName: string; phone: string; note: string | null; service: { nameVi: string; nameEn: string; price: number; durationMin: number; slug: string }; addonPrice?: number; customerPackage?: { id: string; nameVi: string; nameEn: string; totalSessions: number } | null; addons?: { nameVi: string; nameEn: string; price: number; durationMin: number }[] }) {
  return {
    code: b.code, serviceId: b.serviceId, rescheduleCount: b.rescheduleCount, depositAmount: b.depositAmount, paymentStatus: b.paymentStatus, expiresAt: b.expiresAt, staff: b.staff ? { id: b.staff.id, name: b.staff.name } : null, date: b.date, startTime: b.startTime, endTime: b.endTime, status: b.status, customerName: b.customerName, phone: b.phone, note: b.note,
    service: { nameVi: b.service.nameVi, nameEn: b.service.nameEn, price: b.service.price, durationMin: b.service.durationMin, slug: b.service.slug },
    addons: (b.addons ?? []).map((a) => ({ nameVi: a.nameVi, nameEn: a.nameEn, price: a.price, durationMin: a.durationMin })),
    /** Treatment course paying for the visit (the service itself is prepaid). */
    package: b.customerPackage ? { id: b.customerPackage.id, nameVi: b.customerPackage.nameVi, nameEn: b.customerPackage.nameEn, totalSessions: b.customerPackage.totalSessions } : null,
    /** Still to pay at the spa: main service (unless prepaid by a course) + add-ons. */
    totalPrice: (b.customerPackage ? 0 : b.service.price) + (b.addonPrice ?? 0),
  };
}
export type PublicBooking = ReturnType<typeof publicBooking>;
