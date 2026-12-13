import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async redirects() {
    return [
      { source: "/kontakt", destination: "/kontakty", permanent: true },
      { source: "/vina", destination: "/products", permanent: false },
      { source: "/poptavka", destination: "/zadost", permanent: false },
    ];
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "*.public.blob.vercel-storage.com",
      },
    ],
  },
};

export default nextConfig;
