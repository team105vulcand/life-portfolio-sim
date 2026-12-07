import { writeFileSync } from "node:fs";
const base = process.env.NEXT_PUBLIC_BASE_PATH || "";
writeFileSync("public/manifest.webmanifest", JSON.stringify({
  name: "Life Portfolio", short_name: "Life Portfolio",
  description: "A temporal value simulator for allocating the next several years of a life.",
  start_url: `${base}/`, scope: `${base}/`, display: "standalone",
  background_color: "#121311", theme_color: "#121311",
  icons: [
    { src: `${base}/icon.svg`, sizes: "any", type: "image/svg+xml" },
    { src: `${base}/icon-192.png`, sizes: "192x192", type: "image/png" },
    { src: `${base}/icon-512.png`, sizes: "512x512", type: "image/png" },
  ],
}, null, 2));
