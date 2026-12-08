import { formatInTimeZone, toZonedTime } from "date-fns-tz";

export const TZ = "Asia/Ho_Chi_Minh";

export function toMin(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
}

export function toHHMM(min: number): string {
  return `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;
}

/** Today's date (YYYY-MM-DD) and minutes since midnight in spa time zone. */
export function nowInSpa(now = new Date()) {
  const date = formatInTimeZone(now, TZ, "yyyy-MM-dd");
  const z = toZonedTime(now, TZ);
  return { date, minutes: z.getHours() * 60 + z.getMinutes() };
}

/** Build a UTC Date for a spa-local date + HH:mm. */
export function spaDateTime(date: string, hhmm: string): Date {
  // Vietnam has no DST: fixed +07:00
  return new Date(`${date}T${hhmm}:00+07:00`);
}

export function formatVND(n: number): string {
  return `${n.toLocaleString("vi-VN")}đ`;
}

export const WEEKDAYS: Record<string, string[]> = {
  vi: ["Chủ nhật", "Thứ Hai", "Thứ Ba", "Thứ Tư", "Thứ Năm", "Thứ Sáu", "Thứ Bảy"],
  en: ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
};

export function formatDateLong(date: string, locale: string): string {
  const d = new Date(`${date}T00:00:00+07:00`);
  const wd = WEEKDAYS[locale] ?? WEEKDAYS.vi;
  const [y, m, dd] = date.split("-");
  return locale === "en" ? `${wd[d.getUTCDay()]}, ${dd}/${m}/${y}` : `${wd[d.getUTCDay()]}, ${dd}/${m}/${y}`;
}
