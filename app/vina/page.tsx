import type { Metadata } from "next";
import { getProducts, getWineries, wineryIndex } from "../lib/content";
import { wineHaystack } from "../lib/search";
import { JsonLd, breadcrumbLd, itemListLd } from "../lib/structured-data";
import ProductsView, { type WineListMeta } from "./products-view";

export const metadata: Metadata = {
    title: "Naše vína",
    description:
        "Katalog italských a evropských vín od malých vinařů: červená, bílá, růžová, šumivá i oranžová vína. Filtrujte podle země, regionu, odrůdy a stylu.",
    // Filtered views (?country=, ?styl=, ?wine= …) all point here.
    alternates: { canonical: "/vina" },
};

export default async function ProductsPage() {
    const [products, wineries] = await Promise.all([getProducts(), getWineries()]);
    const index = wineryIndex(products, wineries);

    const meta: WineListMeta = Object.fromEntries(
        products.map((wine) => {
            const winery = index.get(wine.id);
            return [
                wine.id,
                {
                    wineryName: winery?.name,
                    winerySlug: winery?.slug,
                    haystack: wineHaystack(wine, winery?.name, winery),
                },
            ];
        }),
    );

    return (
        <>
            <JsonLd
                data={[
                    breadcrumbLd([
                        { name: "Domů", path: "/" },
                        { name: "Naše vína", path: "/vina" },
                    ]),
                    itemListLd("Naše vína", products.map((wine) => `/vina/${wine.slug}`)),
                ]}
            />
            <ProductsView products={products} meta={meta} />
        </>
    );
}
