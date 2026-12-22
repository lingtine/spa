import { z } from "zod";
import { rateLimit } from "@/lib/api";
import { checkCredentials, issueAdminToken } from "@/lib/auth";
import { adminJson, adminPreflight, adminRoute, readJson } from "@/lib/admin-api";

export const dynamic = "force-dynamic";
export const OPTIONS = adminPreflight;

const schema = z.object({ username: z.string().max(100), password: z.string().max(200) });

export const POST = adminRoute(async (req) => {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";
  if (!(await rateLimit(`admin-login:${ip}`, 10))) return adminJson(req, { error: "RATE_LIMITED", message: "Too many attempts" }, { status: 429 });

  const { username, password } = schema.parse(await readJson(req));
  const result = checkCredentials(username, password);
  if (result === "not_configured") return adminJson(req, { error: "NOT_CONFIGURED", message: "Admin login is not configured" }, { status: 503 });
  if (result === "invalid") return adminJson(req, { error: "INVALID_CREDENTIALS", message: "Invalid username or password" }, { status: 401 });

  const accessToken = await issueAdminToken(username);
  return adminJson(req, { accessToken, user: { username: username.trim().toLowerCase(), role: "admin" } });
}, { public: true });
