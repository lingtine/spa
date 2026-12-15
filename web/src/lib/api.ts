import { NextResponse } from "next/server";

function allowedOrigins() {
  return (process.env.CORS_ORIGINS || "").split(",").map((s) => s.trim()).filter(Boolean);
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

/** Tiny in-memory rate limiter (per process). Enough for a single-instance spa site. */
const hits = new Map<string, number[]>();
export function rateLimit(key: string, limit = 5, windowMs = 10 * 60_000) {
  const now = Date.now();
  const arr = (hits.get(key) || []).filter((t) => now - t < windowMs);
  if (arr.length >= limit) return false;
  arr.push(now);
  hits.set(key, arr);
  return true;
}
