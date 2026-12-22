#!/usr/bin/env node
// Sync runtime secrets to the deployed Worker (run from web/ after `wrangler deploy`).
// - Values present in the environment (GitHub secrets) are pushed as-is.
// - SESSION_SECRET and CRON_SECRET are generated once if neither GitHub nor the Worker has them.
// - Nothing is ever printed except secret names.
import { execFileSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { writeFileSync, rmSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const SYNCED = ["ADMIN_PASSWORD", "SESSION_SECRET", "CRON_SECRET", "ZALO_OA_ACCESS_TOKEN", "ZALO_APP_SECRET", "VNPAY_TMN_CODE", "VNPAY_HASH_SECRET"];
const GENERATED = ["SESSION_SECRET", "CRON_SECRET"];

const wrangler = (args, opts = {}) => execFileSync("npx", ["wrangler", ...args], { encoding: "utf8", ...opts });

let existing = new Set();
try {
  const out = wrangler(["secret", "list"], { stdio: ["ignore", "pipe", "pipe"] });
  existing = new Set([...out.matchAll(/"name":\s*"([^"]+)"/g)].map((m) => m[1]));
} catch {
  console.log("Could not list existing secrets; only values provided in the environment will be set.");
}

const payload = {};
for (const k of SYNCED) {
  const v = process.env[k]?.trim(); // drop trailing newlines from pasted values
  if (v) payload[k] = v;
}
for (const k of GENERATED) if (!payload[k] && !existing.has(k)) payload[k] = randomBytes(32).toString("base64url");

const names = Object.keys(payload);
if (names.length) {
  const dir = mkdtempSync(join(tmpdir(), "secrets-"));
  const file = join(dir, "secrets.json");
  writeFileSync(file, JSON.stringify(payload), { mode: 0o600 });
  try {
    wrangler(["secret", "bulk", file], { stdio: ["ignore", "ignore", "inherit"] });
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
const have = new Set([...existing, ...names]);
console.log(`Secrets set this run: ${names.join(", ") || "none"}`);
console.log(`Secrets on Worker: ${[...have].sort().join(", ") || "none"}`);
if (!have.has("ADMIN_PASSWORD")) {
  console.log("::warning::ADMIN_PASSWORD is not set, admin login is disabled. Add it as a secret in the GitHub 'production' environment and re-run, or run: npx wrangler secret put ADMIN_PASSWORD");
}
