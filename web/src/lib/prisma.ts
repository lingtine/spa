import { PrismaClient } from "@prisma/client";
import { PrismaD1 } from "@prisma/adapter-d1";
import { getCloudflareContext } from "@opennextjs/cloudflare";

/**
 * One PrismaClient per D1 binding. On Cloudflare the binding comes from the
 * request context; in `next dev` OpenNext provides a local D1 (.wrangler/state).
 */
const clients = new WeakMap<object, PrismaClient>();

export function getPrisma(): PrismaClient {
  const { env } = getCloudflareContext();
  const db = (env as unknown as { DB: D1Database }).DB;
  let client = clients.get(db);
  if (!client) {
    client = new PrismaClient({ adapter: new PrismaD1(db) });
    clients.set(db, client);
  }
  return client;
}

/** Keeps `prisma.model.method()` call sites unchanged. */
export const prisma = new Proxy({} as PrismaClient, {
  get(_t, prop) {
    const client = getPrisma();
    const value = Reflect.get(client, prop, client);
    return typeof value === "function" ? value.bind(client) : value;
  },
});
