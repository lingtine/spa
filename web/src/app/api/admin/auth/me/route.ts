import { adminJson, adminPreflight, adminRoute } from "@/lib/admin-api";

export const dynamic = "force-dynamic";
export const OPTIONS = adminPreflight;

export const GET = adminRoute(async (req, { admin }) => adminJson(req, { user: { username: admin.username, role: "admin" } }));
