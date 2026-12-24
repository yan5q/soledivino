import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import AddWineButton from "@/app/components/add-wine-button";
import Badges from "@/app/components/badges";
import MobileInquiryBar from "@/app/components/mobile-inquiry-bar";
import LoadInImage from "@/app/components/load-in-image";
import Navbar from "@/app/components/navbar";
import WineTiles from "@/app/components/wine-tiles";
import {
    getProducts,
    getSiteImages,
    getWineries,
    similarWines,
    wineryForWine,
    winesForWinery,
} from "@/app/lib/content";
import type { Product } from "@/app/lib/content-types";
import {
    DEFAULT_ALLERGENS,
    NATURAL_CATEGORY_LABELS,
    PRODUCTION_STYLE_LABELS,
    SWEETNESS_LABELS,
    WINE_TYPE_LABELS,
    bottleFormatsOf,
    subTypeLabel,
} from "@/app/lib/content-types";
import { COUNTRY_LABELS } from "@/app/lib/regions";
import { findWineBySlug } from "@/app/lib/wine-slug";
import { excerpt } from "@/app/lib/seo";
import { JsonLd, breadcrumbLd, wineLd } from "@/app/lib/structured-data";

export const dynamicParams = true;
export const revalidate = 3600;

export async function generateStaticParams() {
    const products = await getProducts();
    return products.map((wine) => ({ slug: wine.slug }));
}

function hasText(value?: string): value is string {
    return Boolean(value?.trim());
}

function StoryBlock({ label, children }: { label: string; children: React.ReactNode }) {
    return (
        <div>
            <h3 className="type-h4 text-[#632734]">{label}</h3>
            <p className="mt-3 font-sans text-base leading-relaxed text-[#1D1D1D] md:text-lg">
                {children}
            </p>
        </div>
    );
}

function SpecRow({ label, value }: { label: string; value: string }) {
    return (
        <div className="flex items-baseline justify-between gap-6 border-b border-[#1D1D1D]/12 py-3 first:pt-0 last:border-b-0 last:pb-0">
            <dt className="shrink-0 font-sans text-base text-[#1D1D1D]/50">
                {label}
            </dt>
            <dd className="text-right font-serif text-lg text-[#1D1D1D] md:text-xl">{value}</dd>
        </div>
    );
}

function wineHasNarrative(wine: Product): boolean {
    return Boolean(
        hasText(wine.aroma) ||
            hasText(wine.tasteProfile) ||
            hasText(wine.finish) ||
            hasText(wine.terroir) ||
            hasText(wine.winemaker) ||
            hasText(wine.productionStyleNote) ||
            wine.productionStyle ||
            wine.naturalCategory ||
            hasText(wine.winemakerPhilosophy) ||
            hasText(wine.emotionalTrace) ||
            hasText(wine.pairing),
    );
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
    const { slug } = await params;
    const [products, wineries] = await Promise.all([getProducts(), getWineries()]);
    const wine = findWineBySlug(products, slug);
    if (!wine) return { title: "Víno nenalezeno" };
    const winery = wineryForWine(wine, wineries);
    const title = [wine.name, wine.vintage].filter(Boolean).join(" ");
    const description =
        excerpt(wine.description) ||
        `${title}${winery ? ` z vinařství ${winery.name}` : ""}, ${wine.regione || wine.region}. Nezávazná poptávka.`;
    return {
        title: winery ? `${title} · ${winery.name}` : title,
        description,
        alternates: { canonical: `/vina/${wine.slug}` },
        openGraph: { title, description, url: `/vina/${wine.slug}` },
    };
}

export default async function WineDetailPage({
    params,
}: {
    params: Promise<{ slug: string }>;
}) {
    const { slug } = await params;
    const [products, wineries, images] = await Promise.all([getProducts(), getWineries(), getSiteImages()]);
    const wine = findWineBySlug(products, slug);

    if (!wine) {
        notFound();
    }

    const winery = wineryForWine(wine, wineries);
    const siblings = winery ? winesForWinery(winery, products).filter((other) => other.id !== wine.id) : [];
    const similar = similarWines(wine, products, new Set(siblings.map((other) => other.id)));

    const regionLabel = [wine.regione, winery?.subregion].filter(Boolean).join(" — ");
    const typeLabel = wine.subType
        ? `${WINE_TYPE_LABELS[wine.type]} · ${subTypeLabel(wine.subType)}`
        : WINE_TYPE_LABELS[wine.type];
    const formats = bottleFormatsOf(wine);
    const selectable = {
        slug: wine.slug,
        name: wine.name,
        bottleFormats: wine.bottleFormats,
        image: wine.image,
        color: wine.color,
    };
    const showNarrative = wineHasNarrative(wine);
    const hasSensory = hasText(wine.aroma) || hasText(wine.tasteProfile) || hasText(wine.finish);
    const hasOrigin =
        hasText(wine.terroir) || hasText(wine.winemaker) || hasText(wine.winemakerPhilosophy);
    const hasStyle =
        wine.productionStyle || wine.naturalCategory || hasText(wine.productionStyleNote);
    const hasClosing = hasText(wine.pairing) || hasText(wine.emotionalTrace);

    return (
        <div className="min-h-screen bg-[#EFEFEF]">
            <JsonLd
                data={[
                    wineLd(wine, winery),
                    breadcrumbLd([
                        { name: "Domů", path: "/" },
                        { name: "Naše vína", path: "/vina" },
                        { name: wine.name, path: `/vina/${wine.slug}` },
                    ]),
                ]}
            />
            <Navbar />

            <main>
                <section className="relative h-[360px] md:h-[420px]">
                    <div className="absolute inset-0 overflow-hidden">
                        <LoadInImage
                            enter="hero-bg-in"
                            src={winery?.heroImage || images.wineDetailHero}
                            alt=""
                            fill
                            className="object-cover"
                            sizes="100vw"
                            priority
                        />
                    </div>
                    {/* The wine's colour tints the whole photo. */}
                    <div className="absolute inset-0 opacity-80" style={{ backgroundColor: wine.color }} />
                    <div className="absolute inset-y-0 left-1/2 w-[240px] -translate-x-1/2 md:w-[340px]">
                        <div className="relative h-full w-full">
                            <LoadInImage
                                enter="panel-image-in"
                                src={wine.image}
                                alt={wine.name}
                                fill
                                className="object-contain p-3 drop-shadow-2xl md:p-4"
                                sizes="(max-width: 768px) 240px, 340px"
                                priority
                            />
                        </div>
                    </div>
                </section>

                <section className="mx-auto grid w-full max-w-6xl gap-12 px-6 pb-12 pt-14 text-center md:grid-cols-2 md:gap-16 md:px-12 md:pt-20 md:pb-16 md:text-left">
                    <div>
                        <h1 className="type-h1 panel-text-in-1 break-words text-[#1D1D1D]">
                            {wine.name}
                        </h1>
                        {winery ? (
                            <Link
                                href={`/vinarstvi/${winery.slug}`}
                                className="panel-text-in-2 mt-2 block break-words font-serif text-2xl text-[#632734] underline-offset-4 hover:underline md:text-3xl"
                            >
                                {winery.name}
                            </Link>
                        ) : null}
                        <p className="panel-text-in-2 mt-3 break-words font-sans text-base text-[#1D1D1D]/70 md:text-lg">
                            {wine.region}
                            {wine.regione ? ` · ${wine.regione}` : ""}
                        </p>
                        <Badges
                            className="panel-text-in-3 mt-5 justify-center md:justify-start"
                            certifications={wine.certifications}
                            awards={wine.awards}
                            availability={wine.availability}
                            featured={wine.isFeatured}
                        />
                        <p className="panel-text-in-3 mx-auto mt-8 max-w-[520px] text-lg leading-relaxed text-[#1D1D1D] md:mx-0">
                            {wine.description}
                        </p>

                        {(wine.productionStyle || wine.naturalCategory) && (
                            <div className="panel-text-in-3 mt-6 flex flex-wrap justify-center gap-x-4 gap-y-2 md:justify-start">
                                {wine.productionStyle ? (
                                    <span className="font-sans text-base text-[#632734]">
                                        {PRODUCTION_STYLE_LABELS[wine.productionStyle]}
                                    </span>
                                ) : null}
                                {wine.productionStyle && wine.naturalCategory ? (
                                    <span className="text-[#1D1D1D]/30" aria-hidden>
                                        ·
                                    </span>
                                ) : null}
                                {wine.naturalCategory ? (
                                    <span className="font-sans text-base text-[#632734]">
                                        {NATURAL_CATEGORY_LABELS[wine.naturalCategory]}
                                    </span>
                                ) : null}
                            </div>
                        )}

                        {wine.editionNote ? (
                            <p className="panel-text-in-3 mt-6 font-serif text-lg text-[#632734] italic">
                                {wine.editionNote}
                            </p>
                        ) : null}

                        <div id="wine-add">
                            <AddWineButton wine={selectable} className="panel-text-in-4 mt-10" />
                        </div>
                        {wine.availability === "on_request" ? (
                            <p className="mt-3 font-sans text-sm text-[#1D1D1D]/70">
                                Alokační víno — dostupnost potvrdíme individuálně.
                            </p>
                        ) : null}
                    </div>

                    <dl className="panel-text-in-3 self-center text-left">
                        {winery ? <SpecRow label="Vinařství" value={winery.name} /> : null}
                        <SpecRow label="Země původu" value={COUNTRY_LABELS[wine.country] ?? wine.region} />
                        {regionLabel ? <SpecRow label="Region" value={regionLabel} /> : null}
                        {wine.appellation ? <SpecRow label="Apelace" value={wine.appellation} /> : null}
                        {wine.grapes?.length ? <SpecRow label="Odrůdy" value={wine.grapes.join(", ")} /> : null}
                        <SpecRow label="Typ" value={typeLabel} />
                        {wine.sweetness ? <SpecRow label="Cukr" value={SWEETNESS_LABELS[wine.sweetness]} /> : null}
                        {wine.vintage ? (
                            <SpecRow label="Ročník" value={wine.vintage === "NV" ? "Bez ročníku (NV)" : wine.vintage} />
                        ) : null}
                        <SpecRow label="Alkohol" value={wine.alcohol ?? "upřesníme v nabídce"} />
                        <SpecRow label="Objem" value={formats.join(" / ")} />
                        {wine.servingTemp ? <SpecRow label="Servírování" value={wine.servingTemp} /> : null}
                        {wine.agingPotential ? <SpecRow label="Potenciál zrání" value={wine.agingPotential} /> : null}
                        <SpecRow label="Alergeny" value={wine.allergens || DEFAULT_ALLERGENS} />
                    </dl>
                </section>

                {showNarrative ? (
                    <section className="border-t border-[#1D1D1D]/10 bg-[#E8E8E8]/60">
                        <div className="mx-auto w-full max-w-6xl space-y-16 px-6 md:px-12 section-y">
                            {hasSensory ? (
                                <div>
                                    <p className="mb-8 font-serif text-2xl text-[#1D1D1D] md:text-3xl">
                                        Smyslový profil
                                    </p>
                                    <div className="grid gap-10 md:grid-cols-3 md:gap-12">
                                        {hasText(wine.aroma) ? (
                                            <StoryBlock label="Aroma">{wine.aroma}</StoryBlock>
                                        ) : null}
                                        {hasText(wine.tasteProfile) ? (
                                            <StoryBlock label="Chuťový profil">{wine.tasteProfile}</StoryBlock>
                                        ) : null}
                                        {hasText(wine.finish) ? (
                                            <StoryBlock label="Dochuť">{wine.finish}</StoryBlock>
                                        ) : null}
                                    </div>
                                </div>
                            ) : null}

                            {hasOrigin ? (
                                <div className="grid gap-10 md:grid-cols-2 md:gap-16">
                                    {hasText(wine.terroir) ? (
                                        <StoryBlock label="Terroir">{wine.terroir}</StoryBlock>
                                    ) : null}
                                    {hasText(wine.winemaker) ? (
                                        <StoryBlock label="Vinař">{wine.winemaker}</StoryBlock>
                                    ) : null}
                                    {hasText(wine.winemakerPhilosophy) ? (
                                        <div className={hasText(wine.terroir) || hasText(wine.winemaker) ? "md:col-span-2" : ""}>
                                            <StoryBlock label="Filozofie vinaře">
                                                {wine.winemakerPhilosophy}
                                            </StoryBlock>
                                        </div>
                                    ) : null}
                                </div>
                            ) : null}

                            {hasStyle && hasText(wine.productionStyleNote) ? (
                                <div className="max-w-3xl">
                                    <StoryBlock
                                        label={
                                            wine.productionStyle
                                                ? `Styl — ${PRODUCTION_STYLE_LABELS[wine.productionStyle]}`
                                                : "Styl"
                                        }
                                    >
                                        {wine.productionStyleNote}
                                    </StoryBlock>
                                </div>
                            ) : null}

                            {hasClosing ? (
                                <div className="grid gap-10 border-t border-[#1D1D1D]/10 pt-12 md:grid-cols-2 md:gap-16">
                                    {hasText(wine.pairing) ? (
                                        <StoryBlock label="Doporučené párování">{wine.pairing}</StoryBlock>
                                    ) : null}
                                    {hasText(wine.emotionalTrace) ? (
                                        <StoryBlock label="Emocionální stopa">{wine.emotionalTrace}</StoryBlock>
                                    ) : null}
                                </div>
                            ) : null}
                        </div>
                    </section>
                ) : null}

                {siblings.length > 0 && winery ? (
                    <section className="border-t border-[#1D1D1D]/10 bg-white section-y">
                        <div className="mx-auto w-full max-w-7xl px-6 md:px-12">
                            <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
                                <h2 className="type-h3 text-[#1D1D1D]">
                                    Další vína z vinařství {winery.name}
                                </h2>
                                <Link
                                    href={`/vinarstvi/${winery.slug}`}
                                    className="font-sans text-sm text-[#1D1D1D] underline underline-offset-4"
                                >
                                    O vinařství
                                </Link>
                            </div>
                            <WineTiles wines={siblings.slice(0, 6)} />
                        </div>
                    </section>
                ) : null}

                {similar.length > 0 ? (
                    <section className="border-t border-[#1D1D1D]/10 section-y">
                        <div className="mx-auto w-full max-w-7xl px-6 md:px-12">
                            <h2 className="type-h3 mb-8 text-[#1D1D1D]">Podobná vína</h2>
                            <WineTiles
                                wines={similar}
                                subtitle={(other) =>
                                    [other.grapes?.join(", "), other.regione].filter(Boolean).join(" · ") || undefined
                                }
                            />
                        </div>
                    </section>
                ) : null}
            </main>
            <MobileInquiryBar wine={selectable} anchorId="wine-add" />
        </div>
    );
}
