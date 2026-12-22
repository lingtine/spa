import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Sen Spa",
    short_name: "Sen Spa",
    description: "Đặt lịch massage, chăm sóc da, gội đầu dưỡng sinh online.",
    start_url: "/vi",
    display: "standalone",
    background_color: "#f7f5f0",
    theme_color: "#1f6f5c",
    icons: [
      { src: "/icon.svg", type: "image/svg+xml", sizes: "any" },
      { src: "/apple-icon.png", type: "image/png", sizes: "180x180" },
      { src: "/icon-512.png", type: "image/png", sizes: "512x512", purpose: "maskable" },
    ],
  };
}
