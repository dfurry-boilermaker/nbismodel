import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Parent folders can contain unrelated lockfiles in local research workspaces.
  turbopack: { root: process.cwd() },
};

export default nextConfig;
