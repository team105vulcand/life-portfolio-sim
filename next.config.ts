import type { NextConfig } from "next";

const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "";

const nextConfig: NextConfig = {
  basePath,
  assetPrefix: basePath || undefined,
  // Static export: the whole app is plain HTML/JS/CSS and can be hosted anywhere
  // (or opened offline as an installed PWA). No server, no backend, no accounts.
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
};

export default nextConfig;
