"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, createContext, createElement, useCallback, useContext, useMemo, type ReactNode } from "react";

/**
 * Set only in the Suspense fallback of <UrlFiltersBoundary>: there the page renders as if the URL had
 * no query, so the static HTML carries the full, unfiltered list instead of an empty placeholder.
 * Crawlers and no-JS visitors get every wine and winery link; the browser swaps in the live tree.
 */
const StaticSearchParams = createContext<URLSearchParams | null>(null);
const NO_PARAMS = new URLSearchParams();

/** Like useSearchParams, but reads an empty query inside the static fallback of <UrlFiltersBoundary>. */
export function useQueryParams(): Pick<URLSearchParams, "get" | "toString"> {
    const fixed = useContext(StaticSearchParams);
    // A given tree is always either inside the fallback or not, so the hook order never changes.
    // eslint-disable-next-line react-hooks/rules-of-hooks
    return fixed ?? useSearchParams();
}

/** Suspense boundary for pages filtered by URL whose fallback is the same page, unfiltered. */
export function UrlFiltersBoundary({ children }: { children: ReactNode }) {
    return createElement(
        Suspense,
        { fallback: createElement(StaticSearchParams.Provider, { value: NO_PARAMS }, children) },
        children,
    );
}

type FilterValue = string | string[] | boolean;

/** Maps each filter key to its URL query param name. */
export type FilterParams<T extends Record<string, FilterValue>> = { [K in keyof T]: string };

function readValue(params: URLSearchParams, name: string, empty: FilterValue): FilterValue {
    if (Array.isArray(empty)) {
        return (params.get(name) ?? "").split(",").map((item) => item.trim()).filter(Boolean);
    }
    if (typeof empty === "boolean") {
        return params.get(name) === "1";
    }
    return params.get(name) ?? "";
}

function writeValue(params: URLSearchParams, name: string, value: FilterValue) {
    const serialized = Array.isArray(value) ? value.join(",") : typeof value === "boolean" ? (value ? "1" : "") : value;
    if (serialized) params.set(name, serialized);
    else params.delete(name);
}

/**
 * Filters live in the URL: shareable links, and Back returns to the same view.
 * Writes use history.replaceState(null, …), which Next's useSearchParams follows without a server round-trip.
 * Params not listed in `paramNames` (e.g. ?wine=) are preserved.
 */
export function useUrlFilters<T extends Record<string, FilterValue>>(
    empty: T,
    paramNames: FilterParams<T>,
    normalize: (filters: T) => T = (filters) => filters,
) {
    const searchParams = useQueryParams();

    const filters = useMemo(() => {
        const params = new URLSearchParams(searchParams.toString());
        const read = { ...empty };
        for (const key of Object.keys(empty) as (keyof T)[]) {
            read[key] = readValue(params, paramNames[key], empty[key]) as T[keyof T];
        }
        return normalize(read);
        // eslint-disable-next-line react-hooks/exhaustive-deps -- empty/paramNames/normalize are static per page
    }, [searchParams]);

    const write = useCallback(
        (next: T) => {
            const params = new URLSearchParams(window.location.search);
            for (const key of Object.keys(empty) as (keyof T)[]) {
                writeValue(params, paramNames[key], next[key]);
            }
            const query = params.toString();
            // Pass null, not history.state: Next ignores replaceState calls whose state carries its
            // internal __NA flag, so useSearchParams would never see the change. Next copies its own
            // state back in for us.
            window.history.replaceState(null, "", `${window.location.pathname}${query ? `?${query}` : ""}`);
        },
        // eslint-disable-next-line react-hooks/exhaustive-deps -- static per page
        [],
    );

    const update = useCallback((patch: Partial<T>) => write({ ...filters, ...patch }), [filters, write]);
    const clear = useCallback(() => write(empty), [write, empty]);

    return { filters, update, clear };
}
