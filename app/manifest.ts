import type { MetadataRoute } from "next";

/** What a phone needs to put the site on its home screen and open it like an app. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Golf Weather Watcher",
    short_name: "Golf Weather",
    description: "Score the weather for a round of golf, anywhere, hour by hour.",
    start_url: "/",
    display: "standalone",
    background_color: "#0c5a9e",
    theme_color: "#166b45",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-mask.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
