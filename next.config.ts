import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async redirects() {
    return [
      { source: "/kontakt", destination: "/kontakty", permanent: true },
      // Old English URLs: keep shared links and any early indexing working.
      { source: "/products", destination: "/vina", permanent: true },
      { source: "/about-wine/:slug", destination: "/vina/:slug", permanent: true },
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
