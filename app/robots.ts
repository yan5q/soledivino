import type { MetadataRoute } from "next";
import { siteUrl } from "./lib/seo";

export default function robots(): MetadataRoute.Robots {
    // Vercel preview deployments must never compete with the real site in search results.
    if (process.env.VERCEL_ENV && process.env.VERCEL_ENV !== "production") {
        return { rules: { userAgent: "*", disallow: "/" } };
    }

    return {
        rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/api/"] },
        sitemap: new URL("/sitemap.xml", siteUrl()).toString(),
    };
}
