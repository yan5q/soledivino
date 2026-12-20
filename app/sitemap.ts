import type { MetadataRoute } from "next";
import { getProducts, getWineries } from "./lib/content";
import { siteUrl } from "./lib/seo";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
    const [products, wineries] = await Promise.all([getProducts(), getWineries()]);
    const url = (path: string) => new URL(path, siteUrl()).toString();
    const images = (...sources: (string | undefined)[]) =>
        sources.filter((src): src is string => Boolean(src)).map((src) => url(src));

    return [
        { url: url("/"), changeFrequency: "weekly", priority: 1 },
        { url: url("/vina"), changeFrequency: "weekly", priority: 0.9 },
        { url: url("/vinarstvi"), changeFrequency: "monthly", priority: 0.8 },
        { url: url("/mapa"), changeFrequency: "monthly", priority: 0.5 },
        { url: url("/kontakty"), changeFrequency: "yearly", priority: 0.5 },
        { url: url("/podminky-poptavky"), changeFrequency: "yearly", priority: 0.2 },
        { url: url("/gdpr"), changeFrequency: "yearly", priority: 0.2 },
        ...products.map((wine) => ({
            url: url(`/vina/${wine.slug}`),
            changeFrequency: "monthly" as const,
            priority: 0.8,
            images: images(wine.image),
        })),
        ...wineries.map((winery) => ({
            url: url(`/vinarstvi/${winery.slug}`),
            changeFrequency: "monthly" as const,
            priority: 0.7,
            images: images(winery.heroImage, ...(winery.galleryImages ?? []).slice(0, 6)),
        })),
    ];
}
