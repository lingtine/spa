// Pure formatting helpers for public review data (kept free of prisma for tests).

/** "Nguyễn Thu Hà" -> "Hà N." : keeps reviews personal without publishing full names. */
export function shortName(full: string): string {
  const parts = full.trim().split(/\s+/).filter(Boolean);
  if (parts.length <= 1) return parts[0] ?? "";
  return `${parts.at(-1)} ${parts[0][0]}.`;
}
