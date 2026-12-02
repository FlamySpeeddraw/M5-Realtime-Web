import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  async rewrites() {
    return [{
      source: "/socket.io/:path*",
      destination: (process.env.BACKEND_URL ?? "http://localhost:3001") + "/socket.io/:path*",
    }];
  },
};

export default nextConfig;
