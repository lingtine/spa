import { ZodError } from "zod";
import { invalidatePublicData } from "./public-data";
import { corsHeaders, json } from "./api";
import { verifyAdminToken } from "./auth";
import { BOOKING_ERROR_STATUS, BookingError } from "./booking";
import { PackageError } from "./packages";

// API cho admin SPA (booking_spa/admin): xác thực Bearer JWT, CORS theo CORS_ORIGINS.

const METHODS = "GET,POST,PUT,PATCH,DELETE,OPTIONS";

export function adminJson(req: Request, body: unknown, init: ResponseInit = {}) {
  return json(req, body, { ...init, headers: { ...corsHeaders(req, METHODS), ...(init.headers || {}) } });
}

export function adminPreflight(req: Request) {
  return new Response(null, { status: 204, headers: corsHeaders(req, METHODS) });
}

export class HttpError extends Error {
  constructor(public status: number, public code: string) {
    super(code);
  }
}

export async function readJson<T = unknown>(req: Request): Promise<T> {
  try {
    return (await req.json()) as T;
  } catch {
    throw new HttpError(400, "invalid_json");
  }
}

type Handler<C> = (req: Request, ctx: C & { admin: { username: string } }) => Promise<Response>;

/** Bọc route admin: kiểm tra token, đổi lỗi nghiệp vụ thành JSON { error, message } kèm mã HTTP. */
export function adminRoute<C = { params: Promise<Record<string, string>> }>(handler: Handler<C>, opts: { public?: boolean } = {}) {
  return async (req: Request, ctx: C): Promise<Response> => {
    try {
      let admin = { username: "" };
      if (!opts.public) {
        const auth = req.headers.get("authorization") || "";
        const token = auth.startsWith("Bearer ") ? auth.slice(7) : auth;
        const verified = await verifyAdminToken(token);
        if (!verified) return adminJson(req, { error: "UNAUTHORIZED", message: "Unauthorized" }, { status: 401 });
        admin = verified;
      }
      const res = await handler(req, { ...ctx, admin });
      // Admin writes (services, settings, hours, reviews…) show on the public pages: drop their cache.
      if (req.method !== "GET" && res.ok) invalidatePublicData();
      return res;
    } catch (e) {
      if (e instanceof HttpError) return adminJson(req, { error: e.code, message: e.code }, { status: e.status });
      if (e instanceof BookingError) return adminJson(req, { error: e.code, message: e.message }, { status: BOOKING_ERROR_STATUS[e.code] });
      if (e instanceof PackageError) return adminJson(req, { error: `PACKAGE_${e.reason}`, message: e.reason }, { status: e.reason === "NOT_FOUND" ? 404 : 409 });
      if (e instanceof ZodError) return adminJson(req, { error: "VALIDATION", message: "Validation failed", errors: e.flatten().fieldErrors }, { status: 422 });
      console.error(e);
      return adminJson(req, { error: "SERVER", message: "Server error" }, { status: 500 });
    }
  };
}

