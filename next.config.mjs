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
    // The `wagmi/connectors` barrel statically re-exports every connector,
    // including optional ones we don't use (Porto, MetaMask SDK / Base account).
    // Their peer packages aren't installed, so stub them to silence
    // "Module not found" warnings. We only use injected/coinbase/walletConnect.
    config.resolve.alias = {
      ...config.resolve.alias,
      porto: false,
      "porto/internal": false,
      accounts: false,
      "@metamask/connect-evm": false,
    }
    return config
  },
}

export default nextConfig
