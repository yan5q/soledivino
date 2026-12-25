import { getProducts, getWineries, wineryForWine } from "@/app/lib/content";
import { OG_SIZE, renderOgCard } from "@/app/lib/og-card";
import { findWineBySlug } from "@/app/lib/wine-slug";

export const size = OG_SIZE;
export const contentType = "image/png";
export const alt = "Víno — Sole di Vino";

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
    const { slug } = await params;
    const [products, wineries] = await Promise.all([getProducts(), getWineries()]);
    const wine = findWineBySlug(products, slug);
    if (!wine) return renderOgCard({ title: "Výběr vín" });
    const winery = wineryForWine(wine, wineries);
    return renderOgCard({
        title: [wine.name, wine.vintage].filter(Boolean).join(" "),
        subtitle: [winery?.name, wine.regione || wine.region].filter(Boolean).join(" · "),
        image: wine.image,
        color: wine.color,
    });
}
