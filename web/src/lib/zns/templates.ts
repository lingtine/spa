import type { Booking, Service, Setting } from "@prisma/client";
import { formatDateLong, formatVND } from "../time";

export type ZnsType = "CREATED" | "CONFIRM" | "REMIND" | "CANCEL" | "RESCHEDULE" | "REVIEW" | "PACKAGE_REMIND";

export function templateIdFor(type: ZnsType): string | undefined {
  const map: Record<ZnsType, string | undefined> = {
    CREATED: process.env.ZALO_ZNS_TEMPLATE_CREATED,
    CONFIRM: process.env.ZALO_ZNS_TEMPLATE_CONFIRM,
    REMIND: process.env.ZALO_ZNS_TEMPLATE_REMIND,
    CANCEL: process.env.ZALO_ZNS_TEMPLATE_CANCEL,
    RESCHEDULE: process.env.ZALO_ZNS_TEMPLATE_RESCHEDULE,
    REVIEW: process.env.ZALO_ZNS_TEMPLATE_REVIEW,
    PACKAGE_REMIND: process.env.ZALO_ZNS_TEMPLATE_PACKAGE_REMIND,
  };
  return map[type] || undefined;
}

/**
 * template_data keys must match the parameters registered on the Zalo OA template.
 * Suggested template texts are documented in README.md.
 */
export function buildTemplateData(booking: Booking & { service: Service }, settings: Setting, extra: Record<string, string> = {}) {
  return {
    ...extra,
    customer_name: booking.customerName,
    service_name: booking.service.nameVi,
    booking_date: formatDateLong(booking.date, "vi"),
    booking_time: booking.startTime,
    booking_code: booking.code,
    // A visit on a treatment course is prepaid: only the add-ons are due.
    price: formatVND((booking.customerPackageId ? 0 : booking.service.price) + (booking.addonPrice ?? 0)),
    spa_name: settings.spaName,
    hotline: settings.hotline,
  };
}

/** Zalo wants 84xxxxxxxxx */
export function toZaloPhone(phone: string) {
  const p = phone.replace(/\D/g, "");
  return p.startsWith("0") ? `84${p.slice(1)}` : p;
}
