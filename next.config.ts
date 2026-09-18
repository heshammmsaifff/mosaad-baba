import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  allowedDevOrigins: [
    "192.168.1.3:3000",
    "192.168.1.3",
    "localhost:3000",
    "127.0.0.1:3000",
  ],
  images: {
    // Nearly every catalog image is served straight from Cloudinary via
    // SafeImage (unoptimized), so the optimizer only handles the few local
    // assets. Cache those aggressively rather than re-encoding them.
    minimumCacheTTL: 2678400, // 31 days
    remotePatterns: [
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
        pathname: "/**",
      },
      {
        // TEMP: hard-coded hero images. Remove when real product images land.
        protocol: "https",
        hostname: "images.unsplash.com",
        pathname: "/**",
      },
      {
        // Fallback placeholder for missing/broken images (see SafeImage).
        protocol: "https",
        hostname: "placehold.co",
        pathname: "/**",
      },
    ],
  },
  experimental: {
    serverActions: {
      bodySizeLimit: "10mb",
    },
  },
};

export default nextConfig;
