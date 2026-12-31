import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@veil/anoma", "@veil/payments", "@veil/shared", "@veil/ui"],
  webpack: (config) => {
    config.experiments = {
      ...config.experiments,
      asyncWebAssembly: true,
    };
    return config;
  },
};

export default nextConfig;
