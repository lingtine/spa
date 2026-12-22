import type { MetadataRoute } from "next";
import { abs } from "@/lib/structured-data";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/api/", "/*/booking/success/", "/*/review/", "/*/admin"] }],
    sitemap: abs("/sitemap.xml"),
  };
}
