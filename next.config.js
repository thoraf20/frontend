/** @type {import('next').NextConfig} */
const nextConfig = {
  // Optimize webpack to reduce memory usage
  webpack: (config, { isServer, dev }) => {
    // Limit cache generations to reduce memory usage
    if (dev && !isServer) {
      config.cache = {
        type: 'filesystem',
        maxMemoryGenerations: 1,
      }
    }
    return config
  },
  // Reduce memory usage during build
  experimental: {
    webpackBuildWorker: false,
  },
  // Compress output
  compress: true,
}

module.exports = nextConfig

