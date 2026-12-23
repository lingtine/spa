import { prisma } from "./prisma";
import { NextResponse } from "next/server";
import { runtimeEnv } from "./secrets";

function allowedOrigins() {
  // runtimeEnv: under `next dev` a value from .dev.vars is only on the Cloudflare context.
  return (runtimeEnv("CORS_ORIGINS") || "").split(",").map((s) => s.trim()).filter(Boolean);
}

export function corsHeaders(req: Request, methods = "GET,POST,OPTIONS") {
  const origin = req.headers.get("origin") || "";
  const allow = allowedOrigins();
  const ok = allow.includes("*") || allow.includes(origin);
  return {
    "Access-Control-Allow-Origin": ok ? origin : "",
    "Access-Control-Allow-Methods": methods,
    "Access-Control-Allow-Headers": "Content-Type,Authorization",
    "Access-Control-Max-Age": "86400",
    Vary: "Origin",
  };
}

export function json(req: Request, body: unknown, init: ResponseInit = {}) {
  return NextResponse.json(body, { ...init, headers: { ...corsHeaders(req), ...(init.headers || {}) } });
}

export function preflight(req: Request) {
  return new NextResponse(null, { status: 204, headers: corsHeaders(req) });
}

/**
 * Fixed-window rate limit stored in D1, so every Worker isolate shares the count.
 * Fails open: a DB hiccup must not block bookings.
 */
export async function rateLimit(key: string, limit = 5, windowMs = 10 * 60_000): Promise<boolean> {
  const windowStart = Math.floor(Date.now() / windowMs) * windowMs;
  try {
    const rows = await prisma.$queryRaw<{ count: number | bigint }[]>`
      INSERT INTO "RateLimit" ("key", "windowStart", "count") VALUES (${key}, ${windowStart}, 1)
      ON CONFLICT("key") DO UPDATE SET
        "count" = CASE WHEN "RateLimit"."windowStart" = excluded."windowStart" THEN "RateLimit"."count" + 1 ELSE 1 END,
        "windowStart" = excluded."windowStart"
      RETURNING "count"`;
    return Number(rows[0]?.count ?? 0) <= limit;
  } catch (e) {
    console.error("rateLimit", e);
    return true;
  }
}

/** Drop counters whose window ended more than a day ago (run from cron). */
export async function pruneRateLimits(now = Date.now()) {
  return prisma.rateLimit.deleteMany({ where: { windowStart: { lt: BigInt(now - 86_400_000) } } });
}
