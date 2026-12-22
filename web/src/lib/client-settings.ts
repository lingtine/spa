/** Public settings shape (same as GET /api/settings), safe to pass to client components. */

export type WeekHours = { weekday: number; closed: boolean; openTime: string; closeTime: string; breakStart: string | null; breakEnd: string | null };

export type PublicSettings = {
  spaName: string;
  hotline: string;
  address: string;
  openTime: string;
  closeTime: string;
  cancelLeadMin: number;
  maxAdvanceDays: number;
  autoConfirm: boolean;
  pendingExpireMin: number;
  maxReschedules: number;
  deposit: { mode: "NONE" | "ALL" | "NO_SHOW"; type: "PERCENT" | "FIXED"; value: number; expireMin: number };
  weekHours: WeekHours[];
};

type SettingRow = {
  spaName: string; hotline: string; address: string; openTime: string; closeTime: string; cancelLeadMin: number; maxAdvanceDays: number;
  autoConfirm: boolean; pendingExpireMin: number; depositMode: string; depositType: string; depositValue: number; depositExpireMin: number;
};

/** Mirror of the /api/settings mapping, for server pages that already hold the rows. */
export function toPublicSettings(s: SettingRow, hours: WeekHours[], opts: { depositOn: boolean; maxReschedules: number }): PublicSettings {
  const mode = opts.depositOn && (s.depositMode === "ALL" || s.depositMode === "NO_SHOW") ? s.depositMode : "NONE";
  return {
    spaName: s.spaName, hotline: s.hotline, address: s.address, openTime: s.openTime, closeTime: s.closeTime,
    cancelLeadMin: s.cancelLeadMin, maxAdvanceDays: s.maxAdvanceDays, autoConfirm: s.autoConfirm, pendingExpireMin: s.pendingExpireMin,
    maxReschedules: opts.maxReschedules,
    deposit: { mode, type: s.depositType === "FIXED" ? "FIXED" : "PERCENT", value: s.depositValue, expireMin: s.depositExpireMin },
    weekHours: hours.map((h) => ({ weekday: h.weekday, closed: h.closed, openTime: h.openTime, closeTime: h.closeTime, breakStart: h.breakStart, breakEnd: h.breakEnd })),
  };
}

/** Weekdays (0 = Sunday) the spa is closed every week. */
export function closedWeekdays(hours: WeekHours[]): number[] {
  return hours.filter((h) => h.closed).map((h) => h.weekday);
}
