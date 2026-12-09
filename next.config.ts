import type { NextConfig } from "next";

// Served by GitHub Pages from the `me1` project repo, i.e. https://meil55.github.io/me1/
// If the site moves to a custom domain or a <user>.github.io repo, set this to "".
const basePath = "/me1";

const nextConfig: NextConfig = {
  output: "export",
  images: { unoptimized: true },
  basePath,
  assetPrefix: basePath,
  trailingSlash: true,
};

export default nextConfig;
