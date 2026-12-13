import type { Metadata } from "next";
import { getProducts, getWineries, wineryIndex } from "../lib/content";
import { wineHaystack } from "../lib/search";
import ProductsView, { type WineListMeta } from "./products-view";

export const metadata: Metadata = { title: "Naše vína — Sole di Vino" };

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

    return <ProductsView products={products} meta={meta} />;
}
