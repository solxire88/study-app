import type { NextConfig } from "next";

// LOCKED (engine zone). Static export: `npm run build` writes a fully static site to /out.
const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
  reactStrictMode: true,
  devIndicators: false,
  // CLAUDE.md is this repo's agent rulebook; stop `next dev` from writing AGENTS.md.
  agentRules: false,
  experimental: { agentUpgrade: false },
};

export default nextConfig;
