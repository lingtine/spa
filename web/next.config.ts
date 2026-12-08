import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";
import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

const nextConfig: NextConfig = {
  serverExternalPackages: ["@prisma/client", ".prisma/client"],
};

export default withNextIntl(nextConfig);

// Gives `next dev` access to Cloudflare bindings (local D1) via getCloudflareContext().
initOpenNextCloudflareForDev();
