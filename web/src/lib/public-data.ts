// Server-only: cached reads for the public marketing pages (home, services, footer).
//
// D1's primary sits far from Vietnamese visitors, so every query on a page view
// costs a long round trip. These reads change only when an admin edits them, so
// each Worker isolate keeps them in memory for a short TTL. Booking logic must
// NOT use this module: it reads fresh data through prisma directly.
import type { BusinessHours, Service, Setting } from "@prisma/client";
import { prisma } from "./prisma";
import { getSettings } from "./settings";
import { shortName } from "./public-data-format";

const TTL_MS = 60_000;
type Entry = { at: number; value: Promise<unknown> };
const store = new Map<string, Entry>();

function cached<T>(key: string, load: () => Promise<T>): Promise<T> {
  const hit = store.get(key);
  if (hit && Date.now() - hit.at < TTL_MS) return hit.value as Promise<T>;
  const value = load();
  store.set(key, { at: Date.now(), value });
  // A failed load must not stay cached.
  value.catch(() => { if (store.get(key)?.value === value) store.delete(key); });
  return value;
}

/** Drops every cached public read in this isolate (other isolates expire within TTL_MS). */
export function invalidatePublicData() {
  store.clear();
}

export const publicSettings = (): Promise<Setting> => cached("settings", getSettings);

/** Main service with the active add-ons customers may book on top of it. */
export type PublicService = Service & { addonList: Service[] };

/** Bookable main services (add-ons are listed under the services they apply to). */
export const publicServices = (): Promise<PublicService[]> =>
  cached("services", async () => {
    const rows = await prisma.service.findMany({
      where: { active: true, isAddon: false },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
      include: { addons: { include: { addon: true } } },
    });
    return rows.map(({ addons, ...s }) => ({
      ...s,
      addonList: addons.map((a) => a.addon).filter((a) => a.active && a.isAddon).sort((a, b) => a.sortOrder - b.sortOrder || a.price - b.price),
    }));
  });

export async function publicService(slug: string): Promise<PublicService | null> {
  return (await publicServices()).find((s) => s.slug === slug) ?? null;
}

export const publicHours = (): Promise<BusinessHours[]> =>
  cached("hours", () => prisma.businessHours.findMany({ orderBy: { weekday: "asc" } }));

export type PublicReview = { rating: number; comment: string; name: string; serviceVi: string; serviceEn: string; createdAt: Date };
export type ReviewSummary = { count: number; average: number; featured: PublicReview[] };

/** Rating summary plus a few recent 4–5 star reviews with a comment (customer name shortened). */
export const publicReviews = (): Promise<ReviewSummary> =>
  cached("reviews", async () => {
    const [agg, rows] = await Promise.all([
      prisma.review.aggregate({ _avg: { rating: true }, _count: { _all: true } }),
      prisma.review.findMany({
        where: { rating: { gte: 4 }, comment: { not: null } },
        orderBy: { createdAt: "desc" },
        take: 6,
        include: { booking: { select: { customerName: true, service: { select: { nameVi: true, nameEn: true } } } } },
      }),
    ]);
    return {
      count: agg._count._all,
      average: Math.round((agg._avg.rating ?? 0) * 10) / 10,
      featured: rows
        .filter((r) => r.comment && r.comment.trim().length > 0)
        .slice(0, 3)
        .map((r) => ({
          rating: r.rating,
          comment: r.comment!.trim(),
          name: shortName(r.booking.customerName),
          serviceVi: r.booking.service.nameVi,
          serviceEn: r.booking.service.nameEn,
          createdAt: r.createdAt,
        })),
    };
  });
