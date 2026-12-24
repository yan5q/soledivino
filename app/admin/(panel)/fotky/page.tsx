import PhotoImport, { type PhotoSlot } from "@/app/admin/components/photo-import";
import { getProductsRaw, getSiteImagesRaw, getWineriesRaw } from "@/app/lib/content";
import { defaultSiteImages } from "@/app/lib/content-migrate";

// Must match the current catalog, not the one from build time.
export const dynamic = "force-dynamic";

export default async function AdminPhotosPage() {
    const [products, wineries, images] = await Promise.all([getProductsRaw(), getWineriesRaw(), getSiteImagesRaw()]);
    // Anything still showing a stock picture counts as "without a photo".
    const stock = new Set([...Object.values(images), ...Object.values(defaultSiteImages())]);
    const hasPhoto = (src?: string) => Boolean(src) && !stock.has(src!);

    const slots: PhotoSlot[] = [
        ...products.map((wine) => ({
            kind: "wine" as const,
            slug: wine.slug,
            name: wine.name,
            hasPhoto: hasPhoto(wine.image),
        })),
        ...wineries.flatMap((winery) => [
            { kind: "wineryTile" as const, slug: winery.slug, name: winery.name, hasPhoto: hasPhoto(winery.tileImage) },
            { kind: "wineryHero" as const, slug: winery.slug, name: winery.name, hasPhoto: hasPhoto(winery.heroImage) },
        ]),
    ];

    return (
        <div>
            <h1 className="font-serif text-2xl text-black md:text-4xl">Import fotek</h1>
            <p className="mt-2 max-w-2xl font-sans text-black/60">
                Vyberte složku <code>fotky/import</code>. Fotky se přiřadí k vínům a vinařstvím podle názvu souboru.
            </p>
            <div className="mt-8">
                <PhotoImport slots={slots} />
            </div>
        </div>
    );
}
