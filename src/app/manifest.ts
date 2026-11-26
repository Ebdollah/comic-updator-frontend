import type { MetadataRoute } from "next";

/**
 * Web app manifest: lets phones and desktop browsers install the dashboard
 * with its own icon and name. Icons come from scripts/generate-icons.mjs.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Comic Updator",
    short_name: "Comics",
    description:
      "New manhwa and manhua debuts from Vortex Scans, Thunder Scans and Kuaikan, tracked daily.",
    start_url: "/",
    display: "standalone",
    background_color: "#090b0e",
    theme_color: "#090b0e",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
