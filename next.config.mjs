/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  eslint: { ignoreDuringBuilds: true },
  experimental: {
    // Makes sure the card fonts ship with the serverless function on Vercel.
    outputFileTracingIncludes: {
      "/api/card/[id]": ["./assets/**/*"],
    },
  },
};

export default nextConfig;
