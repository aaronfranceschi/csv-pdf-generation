import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["playwright", "pdf-lib", "csv-parse"],
};

export default nextConfig;
