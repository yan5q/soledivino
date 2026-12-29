"use client";

import BottleImage from "../components/bottle-image";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AddWineIconButton } from "../components/add-wine-button";
import Badges from "../components/badges";
import { Button } from "../components/button";
import {
    Collapse,
    FacetList,
    FilterSummary,
    FilterToggle,
    SearchField,
    countOptions,
    type ActiveToken,
    type Option,
} from "../components/filters";
import Navbar from "../components/navbar";
import { usePageTransition } from "../components/page-transition";
import {
    NATURAL_CATEGORY_LABELS,
    SWEETNESS_LABELS,
    type NaturalCategory,
    type Product,
    type Sweetness,
} from "../lib/content-types";
import { matchesQuery } from "../lib/search";
import { findWineBySlug } from "../lib/wine-slug";
import { UrlFiltersBoundary, useQueryParams, useUrlFilters, type FilterParams } from "../lib/url-filters";
import {
    COUNTRY_LABELS,
    COUNTRY_ORDER,
    parseCountryId,
    regionLabelForSlug,
    toRegionSlug,
    type CountryId,
} from "../lib/regions";

export type WineListMeta = Record<string, { wineryName?: string; winerySlug?: string; haystack: string }>;

type StyleKey = "red" | "white" | "rose" | "sparkling" | "orange";

const STYLE_LABELS: Record<StyleKey, string> = {
    red: "Červené",
    white: "Bílé",
    rose: "Růžové",
    sparkling: "Šumivé / Pet-Nat",
    orange: "Oranžové / macerované",
};

const SPARKLING_SUBTYPES = new Set(["pet-nat", "metodo-classico", "col-fondo"]);

function wineStyles(wine: Product): StyleKey[] {
    const styles = new Set<StyleKey>([wine.type]);
    if (wine.subType && SPARKLING_SUBTYPES.has(wine.subType)) styles.add("sparkling");
    if (wine.subType === "macerated" || wine.naturalCategory === "orange") styles.add("orange");
    return [...styles];
}

type Filters = {
    [key: string]: string | string[] | boolean;
    query: string;
    styles: string[];
    country: string;
    region: string;
    grapes: string[];
    approach: string;
    certifications: string[];
    sweetness: string[];
    featuredOnly: boolean;
};

const EMPTY_FILTERS: Filters = {
    query: "",
    styles: [],
    country: "",
    region: "",
    grapes: [],
    approach: "",
    certifications: [],
    sweetness: [],
    featuredOnly: false,
};

const FILTER_PARAMS: FilterParams<Filters> = {
    query: "q",
    styles: "styl",
    country: "country",
    region: "region",
    grapes: "odruda",
    approach: "pristup",
    certifications: "certifikace",
    sweetness: "cukr",
    featuredOnly: "doporucene",
};

function activeFilterCount(filters: Filters): number {
    return (
        filters.styles.length +
        (filters.country ? 1 : 0) +
        (filters.region ? 1 : 0) +
        filters.grapes.length +
        (filters.approach ? 1 : 0) +
        filters.certifications.length +
        filters.sweetness.length +
        (filters.featuredOnly ? 1 : 0)
    );
}

function applyFilters(products: Product[], meta: WineListMeta, filters: Filters, skip?: keyof Filters): Product[] {
    return products.filter((wine) => {
        if (skip !== "query" && filters.query && !matchesQuery(meta[wine.id]?.haystack ?? "", filters.query)) return false;
        if (skip !== "styles" && filters.styles.length && !wineStyles(wine).some((style) => filters.styles.includes(style))) return false;
        if (skip !== "country" && filters.country && wine.country !== filters.country) return false;
        if (skip !== "region" && filters.region && toRegionSlug(wine.regione) !== filters.region) return false;
        if (skip !== "grapes" && filters.grapes.length && !(wine.grapes ?? []).some((grape) => filters.grapes.includes(grape))) return false;
        if (skip !== "approach" && filters.approach && wine.naturalCategory !== filters.approach) return false;
        if (
            skip !== "certifications" &&
            filters.certifications.length &&
            !(wine.certifications ?? []).some((item) => filters.certifications.includes(item))
        ) {
            return false;
        }
        if (skip !== "sweetness" && filters.sweetness.length && !(wine.sweetness && filters.sweetness.includes(wine.sweetness))) return false;
        if (skip !== "featuredOnly" && filters.featuredOnly && !wine.isFeatured) return false;
        return true;
    });
}

const WINES_PER_ROW = 3;

/** How long the panel keeps its content while closing; matches the column and sheet animations. */
const PANEL_CLOSE_MS = 300;

function chunkWines(items: Product[], size: number) {
    const rows: Product[][] = [];
    for (let i = 0; i < items.length; i += size) {
        rows.push(items.slice(i, i + size));
    }
    return rows;
}

function ProductsPageContent({
    products,
    meta,
    initialWine,
}: {
    products: Product[];
    meta: WineListMeta;
    initialWine: Product | null;
}) {
    const { navigate } = usePageTransition();
    const { filters, update, clear } = useUrlFilters<Filters>(EMPTY_FILTERS, FILTER_PARAMS, (read) => ({
        ...read,
        // Legacy map links: ?region= without ?country= means Italy.
        country: parseCountryId(read.country) ?? (read.region ? "italy" : ""),
    }));
    const [filtersOpen, setFiltersOpen] = useState(activeFilterCount(filters) > 0);

    const visibleWines = useMemo(() => applyFilters(products, meta, filters), [products, meta, filters]);

    // Facet options count within the other active filters, so numbers stay honest.
    const options = useMemo(() => {
        const within = (skip: keyof Filters) => applyFilters(products, meta, filters, skip);
        const countryWines = within("country");
        const regionWines = within("region").filter((wine) => !filters.country || wine.country === filters.country);
        return {
            styles: countOptions(within("styles").map(wineStyles), (value) => STYLE_LABELS[value as StyleKey]).sort(
                (a, b) => Object.keys(STYLE_LABELS).indexOf(a.value) - Object.keys(STYLE_LABELS).indexOf(b.value),
            ),
            countries: countOptions(countryWines.map((wine) => [wine.country]), (value) =>
                COUNTRY_LABELS[value as CountryId] ?? value,
            ).sort((a, b) => COUNTRY_ORDER.indexOf(a.value as CountryId) - COUNTRY_ORDER.indexOf(b.value as CountryId)),
            regions: filters.country
                ? countOptions(regionWines.map((wine) => [toRegionSlug(wine.regione)]), (value) =>
                      regionLabelForSlug(filters.country as CountryId, value) ?? value,
                  )
                : [],
            grapes: countOptions(within("grapes").map((wine) => wine.grapes ?? [])),
            approach: countOptions(
                within("approach").map((wine) => (wine.naturalCategory ? [wine.naturalCategory] : [])),
                (value) => NATURAL_CATEGORY_LABELS[value as NaturalCategory] ?? value,
            ),
            certifications: countOptions(within("certifications").map((wine) => wine.certifications ?? [])),
            sweetness: countOptions(
                within("sweetness").map((wine) => (wine.sweetness ? [wine.sweetness] : [])),
                (value) => SWEETNESS_LABELS[value as Sweetness] ?? value,
            ).sort(
                (a, b) => Object.keys(SWEETNESS_LABELS).indexOf(a.value) - Object.keys(SWEETNESS_LABELS).indexOf(b.value),
            ),
            featured: within("featuredOnly").filter((wine) => wine.isFeatured).length,
        } satisfies Record<string, Option[] | number>;
    }, [products, meta, filters]);

    const activeCount = activeFilterCount(filters);
    const labelOf = (list: Option[], value: string) => list.find((option) => option.value === value)?.label ?? value;
    const tokens: ActiveToken[] = [
        ...filters.styles.map((value) => ({
            key: `s-${value}`,
            label: STYLE_LABELS[value as StyleKey] ?? value,
            onRemove: () => update({ styles: filters.styles.filter((item) => item !== value) }),
        })),
        ...(filters.country
            ? [{
                  key: "country",
                  label: COUNTRY_LABELS[filters.country as CountryId] ?? filters.country,
                  onRemove: () => update({ country: "", region: "" }),
              }]
            : []),
        ...(filters.region
            ? [{ key: "region", label: labelOf(options.regions, filters.region), onRemove: () => update({ region: "" }) }]
            : []),
        ...filters.grapes.map((value) => ({
            key: `g-${value}`,
            label: value,
            onRemove: () => update({ grapes: filters.grapes.filter((item) => item !== value) }),
        })),
        ...(filters.approach
            ? [{
                  key: "approach",
                  label: NATURAL_CATEGORY_LABELS[filters.approach as NaturalCategory] ?? filters.approach,
                  onRemove: () => update({ approach: "" }),
              }]
            : []),
        ...filters.certifications.map((value) => ({
            key: `c-${value}`,
            label: value,
            onRemove: () => update({ certifications: filters.certifications.filter((item) => item !== value) }),
        })),
        ...filters.sweetness.map((value) => ({
            key: `w-${value}`,
            label: SWEETNESS_LABELS[value as Sweetness] ?? value,
            onRemove: () => update({ sweetness: filters.sweetness.filter((item) => item !== value) }),
        })),
        ...(filters.featuredOnly
            ? [{ key: "featured", label: "Doporučujeme", onRemove: () => update({ featuredOnly: false }) }]
            : []),
        ...(filters.query
            ? [{ key: "query", label: `„${filters.query}“`, onRemove: () => update({ query: "" }) }]
            : []),
    ];
    const rows = chunkWines(visibleWines, WINES_PER_ROW);
    const [selectedWine, setSelectedWine] = useState<Product | null>(initialWine);
    // The wine on screen: outlives selectedWine until the closing animation ends.
    const [panelWine, setPanelWine] = useState<Product | null>(initialWine);
    const [isSwap, setIsSwap] = useState(false);
    const panelRef = useRef<HTMLElement>(null);

    const openPanel = (wine: Product) => {
        setIsSwap(panelWine !== null);
        setSelectedWine(wine);
        setPanelWine(wine);
    };

    const closePanel = useCallback((fromY = 0) => {
        const panel = panelRef.current;
        if (panel) {
            // Inline styles left by a drag would override the closing animation.
            panel.style.animation = panel.style.transform = panel.style.transition = "";
            panel.style.setProperty("--sheet-y", `${fromY}px`);
        }
        setSelectedWine(null);
    }, []);

    useEffect(() => {
        if (selectedWine || !panelWine) {
            return;
        }

        const timer = window.setTimeout(() => setPanelWine(null), PANEL_CLOSE_MS);
        return () => window.clearTimeout(timer);
    }, [selectedWine, panelWine]);

    // Mobile sheet: pull down from the top to close. Native listeners, because React's touchmove is passive.
    const isOpen = selectedWine !== null;
    useEffect(() => {
        const panel = panelRef.current;
        if (!isOpen || !panel || window.matchMedia("(min-width: 768px)").matches) {
            return;
        }

        let startX = 0;
        let startY: number | null = null;
        let startTime = 0;
        let distance = 0;
        let dragging = false;

        const onStart = (event: TouchEvent) => {
            startY = event.touches.length === 1 && panel.scrollTop <= 0 ? event.touches[0].clientY : null;
            startX = event.touches[0].clientX;
            startTime = event.timeStamp;
            distance = 0;
            dragging = false;
        };
        const onMove = (event: TouchEvent) => {
            if (startY === null) return;
            const moved = event.touches[0].clientY - startY;
            if (!dragging) {
                // Up or sideways first: leave the whole gesture to scrolling.
                if (moved <= 0 || Math.abs(event.touches[0].clientX - startX) > moved) {
                    startY = null;
                    return;
                }
                dragging = true;
                panel.style.animation = "none";
                panel.style.transition = "none";
            }
            event.preventDefault();
            distance = Math.max(0, moved);
            panel.style.transform = `translateY(${distance}px)`;
        };
        const onEnd = (event: TouchEvent) => {
            if (!dragging) return;
            dragging = false;
            startY = null;
            const speed = distance / Math.max(1, event.timeStamp - startTime);
            if (event.type === "touchend" && (distance > 110 || (distance > 30 && speed > 0.5))) {
                closePanel(distance);
                return;
            }
            panel.style.transition = "transform 200ms var(--ease-soft)";
            panel.style.transform = "translateY(0)";
        };

        panel.addEventListener("touchstart", onStart, { passive: true });
        panel.addEventListener("touchmove", onMove, { passive: false });
        panel.addEventListener("touchend", onEnd);
        panel.addEventListener("touchcancel", onEnd);
        return () => {
            panel.removeEventListener("touchstart", onStart);
            panel.removeEventListener("touchmove", onMove);
            panel.removeEventListener("touchend", onEnd);
            panel.removeEventListener("touchcancel", onEnd);
        };
    }, [isOpen, closePanel]);

    useEffect(() => {
        if (!selectedWine || window.matchMedia("(min-width: 768px)").matches) {
            return;
        }

        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";

        return () => {
            document.body.style.overflow = previousOverflow;
        };
    }, [selectedWine]);

    const handleMoreClick = () => {
        if (!selectedWine) {
            return;
        }

        navigate(`/vina/${selectedWine.slug}`);
    };

    return (
        <div className="min-h-screen bg-[#EFEFEF]">
            <Navbar />

            <main className="relative w-full">
                <h1 className="sr-only">Výběr vín</h1>
                <div
                    className="relative z-10 grid grid-cols-1 md:transition-[grid-template-columns] md:duration-300 md:ease-soft md:grid-cols-[0_minmax(0,1fr)] md:data-[open=true]:grid-cols-[380px_minmax(0,1fr)]"
                    data-open={selectedWine ? "true" : "false"}
                >
                    {panelWine ? (
                        <button
                            type="button"
                            className={`${isOpen ? "wine-sheet-backdrop-in" : "wine-sheet-backdrop-out pointer-events-none"} fixed inset-0 z-40 bg-black/40 md:hidden`}
                            aria-label="Zavřít detail vína"
                            onClick={() => closePanel()}
                        />
                    ) : null}

                    <aside
                        ref={panelRef}
                        inert={!isOpen}
                        data-swap={isSwap}
                        className={`wine-panel border-r border-black/10 bg-white md:sticky md:top-16 md:z-auto md:self-start md:h-[calc(100vh-4rem)] md:overflow-x-hidden md:overflow-y-auto ${
                            panelWine
                                ? `${isOpen ? "wine-sheet-in" : "wine-sheet-out"} fixed inset-x-0 bottom-0 z-50 max-h-[90dvh] overflow-y-auto overscroll-contain rounded-t-2xl shadow-2xl md:static md:inset-auto md:max-h-none md:rounded-none md:shadow-none`
                                : "hidden md:block"
                        }`}
                    >
                        {panelWine && (
                            // Fixed width on desktop, so the text does not rewrap while the column opens and closes.
                            <div className="relative flex h-full min-h-0 flex-col md:w-[379px]">
                                <span aria-hidden className="absolute left-1/2 top-2 z-10 h-1 w-10 -translate-x-1/2 rounded-full bg-white/50 md:hidden" />
                                <button
                                    type="button"
                                    onClick={() => closePanel()}
                                    className="absolute right-4 top-4 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-black/5 text-[#1D1D1D] md:hidden"
                                    aria-label="Zavřít"
                                >
                                    <svg viewBox="0 0 24 24" fill="none" aria-hidden className="h-5 w-5" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                                        <path d="M6 6l12 12M18 6 6 18" />
                                    </svg>
                                </button>

                                <div className="flex min-h-[280px] flex-1 items-center justify-center transition-colors duration-200 md:min-h-[380px] md:flex-1" style={{ backgroundColor: panelWine.color }}>
                                    <div key={panelWine.id} className="panel-image-in relative mx-auto h-[280px] w-full max-w-[320px] md:h-[320px] md:w-[320px]">
                                        <BottleImage color={panelWine.color} src={panelWine.image} alt={panelWine.name} fill className="object-contain" sizes="320px" priority />
                                    </div>
                                </div>

                                <div key={`${panelWine.id}-text`} className="shrink-0 px-6 py-8 text-center md:px-8 md:py-10">
                                    <h2 className="type-h2 panel-text-in-1 break-words text-[#1D1D1D]">{panelWine.name}</h2>
                                    <p className="panel-text-in-2 mt-2 font-sans text-base text-[#1D1D1D]/70">
                                        {[meta[panelWine.id]?.wineryName, panelWine.region].filter(Boolean).join(" · ")}
                                    </p>
                                    <Badges
                                        className="panel-text-in-3 mt-4 justify-center"
                                        certifications={panelWine.certifications}
                                        availability={panelWine.availability}
                                    />
                                    <p className="panel-text-in-3 mx-auto mt-8 max-w-[250px] text-sm leading-relaxed text-[#1D1D1D]">{panelWine.description}</p>
                                    {/* One frame owns the radius; the halves are square and split by a hairline. */}
                                    <div className="panel-text-in-4 mt-8 flex w-full items-stretch divide-x divide-white/15 overflow-hidden rounded-2xl bg-black">
                                        <Button
                                            type="button"
                                            onClick={handleMoreClick}
                                            className="flex-1 !rounded-none"
                                        >
                                            Více
                                        </Button>
                                        <AddWineIconButton
                                            wine={panelWine}
                                            className="!rounded-none"
                                        />
                                    </div>
                                </div>
                            </div>
                        )}
                    </aside>

                    <section className="mx-auto w-full max-w-7xl px-6 py-8 md:px-12 md:py-10">
                        <div className="mb-8">
                            <div className="flex items-center gap-6 border-b border-[#1D1D1D]/15 pb-2">
                                <SearchField
                                    value={filters.query}
                                    onChange={(query) => update({ query })}
                                    placeholder="Hledat víno, vinařství nebo odrůdu"
                                />
                                <FilterToggle
                                    open={filtersOpen}
                                    count={activeCount}
                                    onClick={() => setFiltersOpen((open) => !open)}
                                />
                            </div>

                            <Collapse open={filtersOpen}>
                                <div className="grid grid-cols-2 gap-x-8 gap-y-9 border-b border-[#1D1D1D]/10 py-8 lg:grid-cols-4">
                                    <FacetList
                                        label="Styl"
                                        options={options.styles}
                                        value={filters.styles}
                                        onChange={(styles) => update({ styles })}
                                    />
                                    <div className="space-y-9">
                                        <FacetList
                                            label="Země"
                                            single
                                            options={options.countries}
                                            value={filters.country ? [filters.country] : []}
                                            onChange={([country = ""]) => update({ country, region: "" })}
                                        />
                                        <FacetList
                                            label="Region"
                                            single
                                            options={options.regions}
                                            value={filters.region ? [filters.region] : []}
                                            onChange={([region = ""]) => update({ region })}
                                        />
                                    </div>
                                    <FacetList
                                        label="Odrůda"
                                        options={options.grapes}
                                        value={filters.grapes}
                                        onChange={(grapes) => update({ grapes })}
                                    />
                                    <div className="space-y-9">
                                        <FacetList
                                            label="Přístup"
                                            single
                                            options={options.approach}
                                            value={filters.approach ? [filters.approach] : []}
                                            onChange={([approach = ""]) => update({ approach })}
                                        />
                                        <FacetList
                                            label="Certifikace"
                                            options={options.certifications}
                                            value={filters.certifications}
                                            onChange={(certifications) => update({ certifications })}
                                        />
                                        <FacetList
                                            label="Cukr"
                                            options={options.sweetness}
                                            value={filters.sweetness}
                                            onChange={(sweetness) => update({ sweetness })}
                                        />
                                        <FacetList
                                            label="Výběr"
                                            options={
                                                options.featured > 0 || filters.featuredOnly
                                                    ? [{ value: "featured", label: "Doporučujeme", count: options.featured }]
                                                    : []
                                            }
                                            value={filters.featuredOnly ? ["featured"] : []}
                                            onChange={(value) => update({ featuredOnly: value.length > 0 })}
                                        />
                                    </div>
                                </div>
                            </Collapse>

                            <div className="pt-4">
                                <FilterSummary
                                    summary={
                                        visibleWines.length === products.length
                                            ? `${products.length} vín`
                                            : `${visibleWines.length} z ${products.length} vín`
                                    }
                                    tokens={tokens}
                                    onClear={clear}
                                />
                            </div>
                        </div>

                        {visibleWines.length === 0 ? (
                            <p className="py-16 text-center text-[#1D1D1D]/70">
                                Tomuto výběru zatím neodpovídá žádné víno.{" "}
                                <Link href="/zadost" className="underline underline-offset-4">
                                    Napište nám
                                </Link>{" "}
                                — rádi poradíme.
                            </p>
                        ) : null}

                        {rows.map((row, rowIndex) => {
                            const rowGridClass =
                                row.length === 1
                                    ? "md:grid-cols-1"
                                    : row.length === 2
                                      ? "md:grid-cols-2"
                                      : "md:grid-cols-3";
                            const colorBarGridClass =
                                row.length === 1
                                    ? "grid-cols-1"
                                    : row.length === 2
                                      ? "grid-cols-2"
                                      : "grid-cols-3";

                            return (
                            <div key={`row-${rowIndex}`} className={rowIndex === 0 ? "mt-2" : ""}>
                                <div
                                    className={`hidden h-[10px] overflow-hidden md:grid ${colorBarGridClass} gap-0`}
                                >
                                    {row.map((wine) => (
                                        <div
                                            key={`${wine.id}-${rowIndex}-color`}
                                            className="h-full min-w-0"
                                            style={{ backgroundColor: wine.color }}
                                        />
                                    ))}
                                </div>

                                <div className={`grid grid-cols-1 gap-0 ${rowGridClass}`}>
                                    {row.map((wine) => (
                                        <div key={`${wine.id}-${rowIndex}-cell`} className="min-w-0">
                                            <div
                                                className="-mx-6 h-[10px] md:hidden"
                                                style={{ backgroundColor: wine.color }}
                                            />
                                        {/* A real link for crawlers and new-tab clicks; a plain click opens the side panel. */}
                                        <Link
                                            href={`/vina/${wine.slug}`}
                                            prefetch={false}
                                            data-no-page-transition
                                            data-selected={selectedWine?.id === wine.id ? "true" : "false"}
                                            onClick={(event) => {
                                                if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
                                                event.preventDefault();
                                                if (selectedWine?.id === wine.id) closePanel();
                                                else openPanel(wine);
                                            }}
                                            className="group relative isolate block h-full w-full cursor-pointer overflow-hidden px-4 py-6 text-center"
                                        >
                                            <div
                                                className="absolute inset-0 -z-10 hidden origin-top scale-y-0 md:block md:transition-transform md:duration-500 md:ease-soft md:group-hover:scale-y-100 md:group-data-[selected=true]:scale-y-100"
                                                style={{ backgroundColor: wine.color }}
                                            />

                                            <div className="relative mx-auto h-[220px] w-full max-w-[300px] md:h-[300px] md:w-[300px]">
                                                <BottleImage color={wine.color} src={wine.image} alt={wine.name} fill className="object-contain" sizes="(max-width: 768px) 100vw, 300px" priority={rowIndex === 0} />
                                            </div>

                                            <h3 className="type-h4 mt-3 break-words text-[#1D1D1D] md:transition-colors md:duration-500 md:group-hover:text-white md:group-data-[selected=true]:text-white">{wine.name}</h3>

                                            <p className="mt-1.5 break-words font-sans text-base text-[#1D1D1D]/70 md:transition-colors md:duration-500 md:group-hover:text-white/70 md:group-data-[selected=true]:text-white">{wine.region}</p>
                                            <p className="mt-1 min-h-[1.25rem] pb-8 font-sans text-sm text-[#632734] md:transition-colors md:duration-500 md:group-hover:text-white md:group-data-[selected=true]:text-white">
                                                {[
                                                    wine.availability === "on_request" ? "Na vyžádání" : null,
                                                    ...(wine.certifications ?? []),
                                                ]
                                                    .filter(Boolean)
                                                    .join(" · ")}
                                            </p>
                                        </Link>
                                        </div>
                                    ))}
                                </div>
                            </div>
                            );
                        })}
                    </section>
                </div>
            </main>
        </div>
    );
}

function ProductsPageContentWithParams({ products, meta }: { products: Product[]; meta: WineListMeta }) {
    const searchParams = useQueryParams();
    const wineSlug = searchParams.get("wine");
    const initialWine = wineSlug ? findWineBySlug(products, wineSlug) ?? null : null;

    return (
        <ProductsPageContent
            key={wineSlug ?? "none"}
            products={products}
            meta={meta}
            initialWine={initialWine}
        />
    );
}

export default function ProductsView({ products, meta }: { products: Product[]; meta: WineListMeta }) {
    return (
        <UrlFiltersBoundary>
            <ProductsPageContentWithParams products={products} meta={meta} />
        </UrlFiltersBoundary>
    );
}
