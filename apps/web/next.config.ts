import type { NextConfig } from "next";

const eveAgentUrl = process.env.EVE_AGENT_URL ?? "http://localhost:2000";

const nextConfig: NextConfig = {
  cacheComponents: true,
  async rewrites() {
    return [
      { source: "/eve/:path*", destination: `${eveAgentUrl}/eve/:path*` },
    ];
  },
};

export default nextConfig;