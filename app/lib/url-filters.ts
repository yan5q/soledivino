"use client";

import { useSearchParams } from "next/navigation";
import { useCallback, useMemo } from "react";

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
    const searchParams = useSearchParams();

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
