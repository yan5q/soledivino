import type { Metadata } from "next";
import { Suspense } from "react";
import Navbar from "@/app/components/navbar";
import { getProducts, getWineries, winesForWinery } from "@/app/lib/content";
import { wineryHaystack } from "@/app/lib/search";
import WineriesView, { type WineryCard } from "./wineries-view";

export const metadata: Metadata = { title: "Vinařství" };

export default async function WineriesPage() {
    const [wineries, products] = await Promise.all([getWineries(), getProducts()]);

    const cards: WineryCard[] = wineries.map((winery) => {
        const wines = winesForWinery(winery, products);
        return { ...winery, wineCount: wines.length, haystack: wineryHaystack(winery, wines) };
    });

    return (
        <div className="min-h-screen bg-black">
            <Navbar />

            {wineries.length === 0 ? (
                <main className="bg-[#EFEFEF] px-6 py-24 text-center">
                    <p className="font-sans text-[#1D1D1D]/70">Zatím tu nemáme žádná vinařství.</p>
                </main>
            ) : (
                <main>
                    <Suspense fallback={<div className="min-h-[50vh] bg-[#EFEFEF]" />}>
                        <WineriesView wineries={cards} />
                    </Suspense>
                </main>
            )}
        </div>
    );
}
