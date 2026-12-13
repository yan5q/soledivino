"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import {
    Collapse,
    FacetList,
    FilterSummary,
    FilterToggle,
    SearchField,
    countOptions,
    type ActiveToken,
} from "../components/filters";
import { AVAILABILITY_LABELS, type Availability, type Winery } from "../lib/content-types";
import { matchesQuery } from "../lib/search";
import { useUrlFilters, type FilterParams } from "../lib/url-filters";

export type WineryCard = Winery & { haystack: string; wineCount: number };

type Filters = {
    [key: string]: string | string[] | boolean;
    query: string;
    country: string;
    region: string;
    subregion: string;
    certifications: string[];
    availability: string;
};

const EMPTY: Filters = { query: "", country: "", region: "", subregion: "", certifications: [], availability: "" };

const PARAMS: FilterParams<Filters> = {
    query: "q",
    country: "zeme",
    region: "region",
    subregion: "podoblast",
    certifications: "certifikace",
    availability: "dostupnost",
};

function apply(wineries: WineryCard[], filters: Filters, skip?: keyof Filters): WineryCard[] {
    return wineries.filter((winery) => {
        if (skip !== "query" && filters.query && !matchesQuery(winery.haystack, filters.query)) return false;
        if (skip !== "country" && filters.country && winery.country !== filters.country) return false;
        if (skip !== "region" && filters.region && winery.regione !== filters.region) return false;
        if (skip !== "subregion" && filters.subregion && winery.subregion !== filters.subregion) return false;
        if (
            skip !== "certifications" &&
            filters.certifications.length &&
            !(winery.certifications ?? []).some((item) => filters.certifications.includes(item))
        ) {
            return false;
        }
        if (skip !== "availability" && filters.availability && winery.availability !== filters.availability) return false;
        return true;
    });
}

export default function WineriesView({ wineries }: { wineries: WineryCard[] }) {
    const { filters, update, clear } = useUrlFilters<Filters>(EMPTY, PARAMS);
    const visible = useMemo(() => apply(wineries, filters), [wineries, filters]);

    const options = useMemo(() => {
        const within = (skip: keyof Filters) => apply(wineries, filters, skip);
        const one = (value?: string) => (value ? [value] : []);
        return {
            countries: countOptions(within("country").map((w) => one(w.country))).sort(
                (a, b) => (b.count ?? 0) - (a.count ?? 0),
            ),
            regions: countOptions(within("region").map((w) => one(w.regione))),
            subregions: countOptions(within("subregion").map((w) => one(w.subregion))),
            certifications: countOptions(within("certifications").map((w) => w.certifications ?? [])),
            availability: countOptions(
                within("availability").map((w) => one(w.availability)),
                (value) => AVAILABILITY_LABELS[value as Availability] ?? value,
            ),
        };
    }, [wineries, filters]);

    const [open, setOpen] = useState(
        () => Boolean(filters.country || filters.region || filters.subregion || filters.availability || filters.certifications.length),
    );
    const single = (key: "country" | "region" | "subregion" | "availability", reset: Partial<Filters> = {}) => ({
        single: true,
        value: filters[key] ? [filters[key]] : [],
        onChange: ([value = ""]: string[]) => update({ [key]: value, ...reset }),
    });

    const tokens: ActiveToken[] = [
        ...(["country", "region", "subregion"] as const)
            .filter((key) => filters[key])
            .map((key) => ({
                key,
                label: filters[key],
                onRemove: () =>
                    update(
                        key === "country"
                            ? { country: "", region: "", subregion: "" }
                            : key === "region"
                              ? { region: "", subregion: "" }
                              : { subregion: "" },
                    ),
            })),
        ...filters.certifications.map((value) => ({
            key: `c-${value}`,
            label: value,
            onRemove: () => update({ certifications: filters.certifications.filter((item) => item !== value) }),
        })),
        ...(filters.availability
            ? [{
                  key: "availability",
                  label: AVAILABILITY_LABELS[filters.availability as Availability] ?? filters.availability,
                  onRemove: () => update({ availability: "" }),
              }]
            : []),
        ...(filters.query ? [{ key: "query", label: `„${filters.query}“`, onRemove: () => update({ query: "" }) }] : []),
    ];
    const activeCount = tokens.filter((token) => token.key !== "query").length;

    return (
        <>
            <section className="bg-[#EFEFEF] px-6 pt-6 pb-5 md:px-12">
                <div className="mx-auto max-w-7xl">
                    <div className="flex items-center gap-6 border-b border-[#1D1D1D]/15 pb-2">
                        <SearchField
                            value={filters.query}
                            onChange={(query) => update({ query })}
                            placeholder="Hledat vinařství, vinaře nebo odrůdu"
                        />
                        <FilterToggle open={open} count={activeCount} onClick={() => setOpen((current) => !current)} />
                    </div>

                    <Collapse open={open}>
                        <div className="grid grid-cols-2 gap-x-8 gap-y-9 border-b border-[#1D1D1D]/10 py-8 lg:grid-cols-4">
                            <FacetList
                                label="Země"
                                options={options.countries}
                                {...single("country", { region: "", subregion: "" })}
                            />
                            <FacetList label="Region" options={options.regions} {...single("region", { subregion: "" })} />
                            <FacetList label="Podoblast" options={options.subregions} {...single("subregion")} />
                            <div className="space-y-9">
                                <FacetList
                                    label="Certifikace"
                                    options={options.certifications}
                                    value={filters.certifications}
                                    onChange={(certifications) => update({ certifications })}
                                />
                                <FacetList label="Dostupnost" options={options.availability} {...single("availability")} />
                            </div>
                        </div>
                    </Collapse>

                    <div className="pt-4">
                        <FilterSummary
                            summary={
                                visible.length === wineries.length
                                    ? `${wineries.length} vinařství`
                                    : `${visible.length} z ${wineries.length} vinařství`
                            }
                            tokens={tokens}
                            onClear={clear}
                        />
                    </div>
                </div>
            </section>

            {visible.length === 0 ? (
                <div className="bg-[#EFEFEF] px-6 py-24 text-center">
                    <p className="font-sans text-[#1D1D1D]/70">Tomuto výběru neodpovídá žádné vinařství.</p>
                </div>
            ) : (
                <div className="grid grid-cols-2 gap-px bg-black md:grid-cols-3">
                    {visible.map((winery, index) => (
                        <Link
                            key={winery.id}
                            href={`/vinarstvi/${winery.slug}`}
                            className="group relative isolate block aspect-square overflow-hidden bg-[#1D1D1D]"
                        >
                            <Image
                                src={winery.tileImage}
                                alt=""
                                fill
                                priority={index < 3}
                                className="object-cover grayscale transition-[filter] duration-500 group-hover:grayscale-0"
                                sizes="(max-width: 768px) 50vw, 33vw"
                            />
                            <div className="absolute inset-0 bg-black/25 transition-colors duration-500 group-hover:bg-black/10" />
                            <div className="absolute inset-0 flex items-center justify-center px-4 md:px-6">
                                {winery.logo ? (
                                    <Image
                                        src={winery.logo}
                                        alt={winery.name}
                                        width={220}
                                        height={90}
                                        className="h-auto max-h-14 w-auto max-w-[72%] object-contain drop-shadow-md md:max-h-16"
                                    />
                                ) : (
                                    <span className="text-center font-serif text-2xl leading-tight text-white drop-shadow-md md:text-3xl">
                                        {winery.name}
                                    </span>
                                )}
                            </div>
                            <div className="absolute inset-x-0 bottom-0 flex flex-wrap items-end justify-between gap-2 p-3 font-sans text-xs text-white md:p-4 md:text-sm">
                                <span className="drop-shadow">
                                    {[winery.regione, winery.subregion].filter(Boolean).join(" · ") || winery.country}
                                </span>
                                <span className="flex flex-wrap gap-1.5">
                                    {winery.availability === "on_request" ? (
                                        <span className="rounded-full bg-white px-2 py-0.5 text-[11px] text-black">Na vyžádání</span>
                                    ) : null}
                                    {(winery.certifications ?? []).slice(0, 2).map((item) => (
                                        <span key={item} className="rounded-full bg-black/50 px-2 py-0.5 text-[11px] backdrop-blur">
                                            {item}
                                        </span>
                                    ))}
                                </span>
                            </div>
                        </Link>
                    ))}
                </div>
            )}
        </>
    );
}
