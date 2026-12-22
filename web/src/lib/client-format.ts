/** Pure helpers shared by the booking wizard, lookup and success page (safe client-side). */

/** Strip spaces/dots/dashes/brackets and turn a +84/84 prefix into 0. */
export function normalizePhone(input: string): string {
  let p = input.replace(/[\s.\-()]/g, "");
  if (p.startsWith("+84")) p = `0${p.slice(3)}`;
  else if (p.startsWith("84") && p.length === 11) p = `0${p.slice(2)}`;
  return p;
}

export function isValidPhone(input: string): boolean {
  return /^0\d{9}$/.test(normalizePhone(input));
}

/** 0912345678 → "0912 *** 678". */
export function maskPhone(phone: string): string {
  const p = normalizePhone(phone);
  if (p.length < 7) return p;
  return `${p.slice(0, 4)} *** ${p.slice(-3)}`;
}

/** Accept "abc123", "spa-abc123", " SPA-ABC123 " → "SPA-ABC123". */
export function normalizeCode(input: string): string {
  const c = input.trim().toUpperCase().replace(/\s+/g, "");
  if (!c) return "";
  if (c.startsWith("SPA-")) return c;
  // Codes are 4 (old) or 6 chars and may themselves start with "SPA", so only drop a
  // typed "SPA" prefix when what is left is a valid code length and the whole is not.
  const bare = (n: number) => n === 4 || n === 6;
  if (c.startsWith("SPA") && bare(c.length - 3) && !bare(c.length)) return `SPA-${c.slice(3)}`;
  return `SPA-${c}`;
}

/** Format a Date as time/date in the spa time zone, in the page locale. */
export function formatSpaTime(d: Date | string, locale: string): string {
  return new Date(d).toLocaleTimeString(locale === "en" ? "en-GB" : "vi-VN", { timeZone: "Asia/Ho_Chi_Minh", hour: "2-digit", minute: "2-digit" });
}

export function formatSpaDate(d: Date | string, locale: string): string {
  return new Date(d).toLocaleDateString(locale === "en" ? "en-GB" : "vi-VN", { timeZone: "Asia/Ho_Chi_Minh", day: "2-digit", month: "2-digit" });
}

/** Weekday (0 = Sunday) of a YYYY-MM-DD date. */
export function weekdayOf(date: string): number {
  return new Date(`${date}T00:00:00Z`).getUTCDay();
}

/** Booking API error codes → booking.err.* message keys. */
export const BOOKING_ERROR_CODES = ["SLOT_TAKEN", "DAY_OFF", "PAST", "TOO_FAR", "TOO_LATE", "INVALID_STATE", "RESCHEDULE_LIMIT", "BLOCKED", "NOT_FOUND", "SERVICE_NOT_FOUND", "ADDON_INVALID", "rate_limited", "validation"] as const;
export type BookingErrorCode = (typeof BOOKING_ERROR_CODES)[number];

export function bookingErrorCode(error: unknown): BookingErrorCode | "generic" {
  return typeof error === "string" && (BOOKING_ERROR_CODES as readonly string[]).includes(error) ? (error as BookingErrorCode) : "generic";
}

/** Minimal .ics for one appointment (times in Asia/Ho_Chi_Minh, fixed +07:00). */
export function buildIcs(o: { uid: string; title: string; date: string; startTime: string; endTime: string; location?: string; description?: string }): string {
  const toUtc = (hhmm: string) => new Date(`${o.date}T${hhmm}:00+07:00`).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const esc = (s: string) => s.replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/([,;])/g, "\\$1");
  return [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Sen Spa//Booking//VI", "CALSCALE:GREGORIAN", "BEGIN:VEVENT",
    `UID:${o.uid}`, `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "")}`,
    `DTSTART:${toUtc(o.startTime)}`, `DTEND:${toUtc(o.endTime)}`, `SUMMARY:${esc(o.title)}`,
    ...(o.location ? [`LOCATION:${esc(o.location)}`] : []), ...(o.description ? [`DESCRIPTION:${esc(o.description)}`] : []),
    "END:VEVENT", "END:VCALENDAR",
  ].join("\r\n");
}

/** Google Calendar "add event" link for the same appointment. */
export function googleCalendarUrl(o: { title: string; date: string; startTime: string; endTime: string; location?: string; description?: string }): string {
  const toUtc = (hhmm: string) => new Date(`${o.date}T${hhmm}:00+07:00`).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const qs = new URLSearchParams({ action: "TEMPLATE", text: o.title, dates: `${toUtc(o.startTime)}/${toUtc(o.endTime)}`, ctz: "Asia/Ho_Chi_Minh", ...(o.location ? { location: o.location } : {}), ...(o.description ? { details: o.description } : {}) });
  return `https://calendar.google.com/calendar/render?${qs}`;
}
