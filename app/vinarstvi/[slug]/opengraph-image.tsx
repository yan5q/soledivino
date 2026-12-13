import { getWineries, wineryBySlug } from "@/app/lib/content";
import { OG_SIZE, renderOgCard } from "@/app/lib/og-card";

export const size = OG_SIZE;
export const contentType = "image/png";
export const alt = "Vinařství — Sole di Vino";

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
    const { slug } = await params;
    const winery = wineryBySlug(await getWineries(), slug);
    if (!winery) return renderOgCard({ title: "Vinařství" });
    return renderOgCard({
        title: winery.name,
        subtitle: [winery.regione, winery.country].filter(Boolean).join(" · "),
        image: winery.tileImage,
        imageFit: "cover",
    });
}
