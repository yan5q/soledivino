import type { Metadata } from "next";
import Link from "next/link";
import Navbar from "../components/navbar";
import ZadostForm, { type CatalogWine } from "../components/zadost-form";
import { getInquirySettings, getProducts, getWineries, wineryIndex } from "../lib/content";
import { bottleFormatsOf } from "../lib/content-types";
import { wineHaystack } from "../lib/search";

export const metadata: Metadata = {
    title: "Poptávka vín",
    // The visitor's own inquiry cart: nothing to rank, but its links are worth following.
    robots: { index: false, follow: true },
};

export default async function ZadostPage({
    searchParams,
}: {
    searchParams: Promise<{ vinarstvi?: string }>;
}) {
    const [{ vinarstvi }, settings, products, wineries] = await Promise.all([
        searchParams,
        getInquirySettings(),
        getProducts(),
        getWineries(),
    ]);

    const index = wineryIndex(products, wineries);
    const catalog: CatalogWine[] = products.map((wine) => {
        const winery = index.get(wine.id);
        return {
            slug: wine.slug,
            name: wine.name,
            vintage: wine.vintage,
            image: wine.image,
            color: wine.color,
            wineryName: winery?.name,
            winerySlug: winery?.slug,
            bottleFormats: bottleFormatsOf(wine),
            onRequest: wine.availability === "on_request",
            haystack: wineHaystack(wine, winery?.name, winery),
        };
    });

    const prefill = vinarstvi ? wineries.find((winery) => winery.slug === vinarstvi) : undefined;

    return (
        <div className="min-h-screen bg-white">
            <Navbar />

            <main className="mx-auto max-w-6xl px-6 md:px-12 section-y">
                <h1 className="type-h1 text-center text-black">Poptávka vín</h1>
                <p className="mx-auto mt-5 mb-14 max-w-2xl text-center font-sans text-base leading-relaxed text-black/70">
                    Vyberte vína a počet lahví, nebo nám jen napište, co hledáte. Ozveme se s nezávaznou nabídkou —
                    ověříme dostupnost, ročník a cenu.{" "}
                    <Link href="/podminky-poptavky" className="underline underline-offset-2">
                        Jak to funguje
                    </Link>
                </p>
                <ZadostForm
                    key={vinarstvi ?? "none"}
                    enabled={settings.enabled}
                    disabledMessage={settings.disabledMessage}
                    catalog={catalog}
                    prefillWinery={prefill ? { slug: prefill.slug, name: prefill.name } : null}
                />
            </main>
        </div>
    );
}
