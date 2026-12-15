import { sendReminders } from "@/lib/zns/events";
import { adminJson, adminPreflight, adminRoute } from "@/lib/admin-api";

export const dynamic = "force-dynamic";
export const OPTIONS = adminPreflight;

/** Chạy tay việc gửi ZNS nhắc lịch (giống cron). */
export const POST = adminRoute(async (req) => adminJson(req, await sendReminders()));
