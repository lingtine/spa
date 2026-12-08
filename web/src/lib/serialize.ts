export function publicBooking(b: { code: string; date: string; startTime: string; endTime: string; status: string; customerName: string; phone: string; note: string | null; service: { nameVi: string; nameEn: string; price: number; durationMin: number; slug: string } }) {
  return {
    code: b.code, date: b.date, startTime: b.startTime, endTime: b.endTime, status: b.status, customerName: b.customerName, phone: b.phone, note: b.note,
    service: { nameVi: b.service.nameVi, nameEn: b.service.nameEn, price: b.service.price, durationMin: b.service.durationMin, slug: b.service.slug },
  };
}
export type PublicBooking = ReturnType<typeof publicBooking>;
