import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Branded FAST Timetable",
    short_name: "FAST Timetable",
    description: "Live FAST university timetable by MKS Brand.",
    start_url: "/",
    display: "standalone",
    background_color: "#f6f8f5",
    theme_color: "#064e3b",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
