import type { Metadata } from "next";
import Navbar from "@/app/components/navbar";
import { getProducts, getWineries, winesForWinery } from "@/app/lib/content";
import { wineryHaystack } from "@/app/lib/search";
import { UrlFiltersBoundary } from "@/app/lib/url-filters";
import { JsonLd, breadcrumbLd, itemListLd } from "@/app/lib/structured-data";
import WineriesView, { type WineryCard } from "./wineries-view";

export const metadata: Metadata = {
    title: "Vinařství",
    description:
        "Malá rodinná vinařství z Itálie a Evropy, se kterými spolupracujeme. Poznejte jejich příběh, filozofii a vína.",
    alternates: { canonical: "/vinarstvi" },
};

export default async function WineriesPage() {
    const [wineries, products] = await Promise.all([getWineries(), getProducts()]);

    const cards: WineryCard[] = wineries.map((winery) => {
        const wines = winesForWinery(winery, products);
        return { ...winery, wineCount: wines.length, haystack: wineryHaystack(winery, wines) };
    });

    return (
        <div className="min-h-screen bg-black">
            <JsonLd
                data={[
                    breadcrumbLd([
                        { name: "Domů", path: "/" },
                        { name: "Vinařství", path: "/vinarstvi" },
                    ]),
                    itemListLd("Vinařství", wineries.map((winery) => `/vinarstvi/${winery.slug}`)),
                ]}
            />
            <Navbar />
            <h1 className="sr-only">Vinařství</h1>

            {wineries.length === 0 ? (
                <main className="bg-[#EFEFEF] px-6 py-24 text-center">
                    <p className="font-sans text-[#1D1D1D]/70">Zatím tu nemáme žádná vinařství.</p>
                </main>
            ) : (
                <main>
                    <UrlFiltersBoundary>
                        <WineriesView wineries={cards} />
                    </UrlFiltersBoundary>
                </main>
            )}
        </div>
    );
}
