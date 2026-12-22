import { prisma } from "./prisma";

/** Reads the single Setting row; creates it with defaults only when missing (no write on every call). */
export async function getSettings() {
  return (await prisma.setting.findUnique({ where: { id: 1 } })) ?? prisma.setting.upsert({ where: { id: 1 }, update: {}, create: { id: 1 } });
}
