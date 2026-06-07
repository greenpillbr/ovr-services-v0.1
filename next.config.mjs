/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    unoptimized: true,
  },
  serverExternalPackages: ["better-auth", "kysely", "pg", "nanostores"],
  webpack(config) {
    // Stub optional/peer deps that wagmi/connectors barrel re-exports but we don't use.
    // Without this, webpack fails the build on "porto/internal" and "accounts".
    config.resolve.alias = {
      ...config.resolve.alias,
      "porto/internal": false,
      "accounts": false,
    }
    return config
  },
}

export default nextConfig
