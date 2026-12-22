import type { Service } from "@prisma/client";
import ServiceArt from "./ServiceArt";

/** Service photo when the admin set one (Service.imageUrl), otherwise the category artwork. */
export default function ServiceMedia({ s, alt, className, priority = false }: { s: Pick<Service, "id" | "category" | "imageUrl">; alt: string; className?: string; priority?: boolean }) {
  if (s.imageUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- remote admin URLs; no image optimizer on Workers
      <img src={s.imageUrl} alt={alt} width={800} height={600} className={className} loading={priority ? "eager" : "lazy"} decoding="async" fetchPriority={priority ? "high" : "auto"} />
    );
  }
  return <ServiceArt category={s.category} id={s.id} className={className} />;
}
