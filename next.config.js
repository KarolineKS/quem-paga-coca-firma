/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  webpack: (config, { dev, isServer }) => {
    if (dev) {
      // Desabilitar cache em desenvolvimento para evitar problemas
      config.cache = false;
    }
    return config;
  },
}

module.exports = nextConfig
