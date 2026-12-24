"use server";

import { verifySession } from "@/app/lib/auth";
import { saveCarousel, saveFeatured, saveProducts, saveWineries } from "@/app/lib/content-actions";
import { getCarouselRaw, getFeaturedRaw, getProductsRaw, getWineriesRaw } from "@/app/lib/content";
import type { PhotoTarget } from "@/app/lib/photo-names";

export type UploadedPhoto = PhotoTarget & { url: string };

const UPLOADED_URL = /^(https:\/\/[a-z0-9-]+\.public\.blob\.vercel-storage\.com\/|\/uploads\/)/;

/** Writes all uploaded photos in one go. Only image fields change; everything else stays as stored. */
export async function applyPhotosAction(photos: UploadedPhoto[]): Promise<{ applied: number; error?: string }> {
    if (!(await verifySession())) return { applied: 0, error: "Přihlášení vypršelo. Přihlaste se znovu." };
    if (!Array.isArray(photos) || photos.some((photo) => !UPLOADED_URL.test(String(photo?.url)))) {
        return { applied: 0, error: "Neplatná adresa obrázku." };
    }

    const urls = (kind: PhotoTarget["kind"]) =>
        new Map(photos.filter((photo) => photo.kind === kind).map((photo) => [photo.slug, photo.url]));
    const wineUrls = urls("wine");
    const tileUrls = urls("wineryTile");
    const heroUrls = urls("wineryHero");
    let applied = 0;

    try {
        if (wineUrls.size) {
            const [products, carousel, featured] = await Promise.all([
                getProductsRaw(),
                getCarouselRaw(),
                getFeaturedRaw(),
            ]);
            const previous = new Map(products.map((wine) => [wine.slug, wine.image]));
            // The homepage keeps its own copy of each photo: follow the wine unless a different photo was chosen there.
            const follow = <T extends { productSlug: string; image: string }>(item: T): T => {
                const url = wineUrls.get(item.productSlug);
                return url && item.image === previous.get(item.productSlug) ? { ...item, image: url } : item;
            };
            const nextCarousel = carousel.map(follow);
            const nextFeatured = featured.map(follow);

            await saveProducts(
                products.map((wine) => {
                    const url = wineUrls.get(wine.slug);
                    if (!url) return wine;
                    applied += 1;
                    return { ...wine, image: url };
                }),
            );
            if (nextCarousel.some((item, index) => item !== carousel[index])) await saveCarousel(nextCarousel);
            if (nextFeatured.some((item, index) => item !== featured[index])) await saveFeatured(nextFeatured);
        }

        if (tileUrls.size || heroUrls.size) {
            const wineries = await getWineriesRaw();
            await saveWineries(
                wineries.map((winery) => {
                    const tileImage = tileUrls.get(winery.slug);
                    const heroImage = heroUrls.get(winery.slug);
                    if (!tileImage && !heroImage) return winery;
                    applied += (tileImage ? 1 : 0) + (heroImage ? 1 : 0);
                    return {
                        ...winery,
                        tileImage: tileImage ?? winery.tileImage,
                        heroImage: heroImage ?? winery.heroImage,
                    };
                }),
            );
        }
    } catch (error) {
        console.error("Photo import failed:", error);
        return { applied, error: "Uložení se nezdařilo. Zkuste import spustit znovu." };
    }

    return { applied };
}
