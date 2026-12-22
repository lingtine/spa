import { NextResponse } from "next/server";
import { runScheduledJobs } from "@/lib/jobs";

export const dynamic = "force-dynamic";

function authorized(req: Request) {
  const expected = process.env.CRON_SECRET;
  if (!expected) return process.env.NODE_ENV !== "production";
  const h = req.headers.get("x-cron-secret") || req.headers.get("authorization")?.replace("Bearer ", "");
  return h === expected;
}

export async function POST(req: Request) {
  if (!authorized(req)) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const result = await runScheduledJobs();
  return NextResponse.json(result);
}
export const GET = POST;
