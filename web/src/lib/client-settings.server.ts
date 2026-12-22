// Server-only: loads the public settings for pages that pass them to client components as props.
import { prisma } from "@/lib/prisma";
import { getSettings } from "@/lib/settings";
import { MAX_RESCHEDULES } from "@/lib/booking";
import { paymentProvider } from "@/lib/payments/provider";
import { toPublicSettings, type PublicSettings } from "./client-settings";

export async function loadPublicSettings(): Promise<PublicSettings> {
  const [s, hours] = await Promise.all([getSettings(), prisma.businessHours.findMany({ orderBy: { weekday: "asc" } })]);
  return toPublicSettings(s, hours, { depositOn: s.depositMode !== "NONE" && paymentProvider().configured(), maxReschedules: MAX_RESCHEDULES });
}
