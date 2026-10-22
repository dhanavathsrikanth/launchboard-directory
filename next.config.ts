import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  distDir: process.env.LAUNCHBOARD_DIST_DIR || '.next',
  experimental: {
    cpus: 1,
    webpackMemoryOptimizations: true,
    preloadEntriesOnStart: false,
  },
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: 'res.cloudinary.com' },
      { protocol: 'https', hostname: 'images.unsplash.com' },
    ],
  },
};

export default nextConfig;
