"use client";

import { useState } from "react";

export type Option = { value: string; label: string; count?: number };


export function toggleValue(list: string[], value: string): string[] {
    return list.includes(value) ? list.filter((item) => item !== value) : [...list, value];
}

/** Muted label above each filter group. */
export function FilterLabel({ children }: { children: React.ReactNode }) {
    return <p className="mb-3 font-sans text-sm text-[#1D1D1D]/50">{children}</p>;
}

/** Underlined search field: no box, hairline rule, matches the rest of the site. */
export function SearchField({
    value,
    onChange,
    placeholder,
}: {
    value: string;
    onChange: (value: string) => void;
    placeholder: string;
}) {
    return (
        <label className="relative flex min-w-0 flex-1 items-center gap-3">
            <svg
                viewBox="0 0 24 24"
                fill="none"
                aria-hidden
                className={`h-[18px] w-[18px] shrink-0 text-[#1D1D1D]/50`}
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
            >
                <circle cx="11" cy="11" r="7" />
                <path d="m20 20-3.5-3.5" />
            </svg>
            <span className="sr-only">{placeholder}</span>
            <input
                type="search"
                value={value}
                onChange={(event) => onChange(event.target.value)}
                placeholder={placeholder}
                className={`w-full min-w-0 bg-transparent py-2 font-serif text-lg text-[#1D1D1D] outline-none placeholder:text-[#1D1D1D]/30 placeholder:font-serif md:text-xl [&::-webkit-search-cancel-button]:hidden`}
            />
            {value ? (
                <button
                    type="button"
                    onClick={() => onChange("")}
                    className={`shrink-0 font-sans text-sm text-[#1D1D1D]/50 hover:text-[#1D1D1D]`}
                    aria-label="Smazat hledání"
                >
                    Smazat
                </button>
            ) : null}
        </label>
    );
}

/** "Filtrovat +/−" text toggle with the number of active filters. */
export function FilterToggle({
    open,
    count,
    onClick,
}: {
    open: boolean;
    count: number;
    onClick: () => void;
}) {
    return (
        <button
            type="button"
            aria-expanded={open}
            onClick={onClick}
            className="flex shrink-0 items-center gap-2 font-sans text-base text-[#1D1D1D] transition-colors hover:text-[#632734]"
        >
            Filtrovat
            {count > 0 ? <span className="text-[#632734] tabular-nums">({count})</span> : null}
            <span aria-hidden className="w-3 text-center text-base leading-none">
                {open ? "−" : "+"}
            </span>
        </button>
    );
}

/**
 * Vertical list of text options with a small square (multi) or round (single) marker.
 * Long lists collapse to `limit` items with a "show all" link.
 */
export function FacetList({
    label,
    options,
    value,
    onChange,
    single = false,
    limit = 7,
}: {
    label: string;
    options: Option[];
    value: string[];
    onChange: (value: string[]) => void;
    single?: boolean;
    limit?: number;
}) {
    const [expanded, setExpanded] = useState(false);
    if (options.length === 0) return null;

    // Keep selected options visible even when collapsed.
    const collapsed = options.slice(0, limit);
    const hiddenSelected = options.slice(limit).filter((option) => value.includes(option.value));
    const visible = expanded ? options : [...collapsed, ...hiddenSelected];
    const rest = options.length - visible.length;

    return (
        <div role="group" aria-label={label}>
            <FilterLabel>{label}</FilterLabel>
            <ul className="space-y-1.5">
                {visible.map((option) => {
                    const active = value.includes(option.value);
                    return (
                        <li key={option.value}>
                            <button
                                type="button"
                                aria-pressed={active}
                                onClick={() =>
                                    onChange(single ? (active ? [] : [option.value]) : toggleValue(value, option.value))
                                }
                                className={`group flex w-full items-center gap-3 py-0.5 text-left font-sans text-[15px] transition-colors ${
                                    active ? "text-[#1D1D1D]" : "text-[#1D1D1D]/70 hover:text-[#1D1D1D]"
                                }`}
                            >
                                <span
                                    aria-hidden
                                    className={`h-2.5 w-2.5 shrink-0 border transition-colors ${single ? "rounded-full" : ""} ${
                                        active
                                            ? "border-[#632734] bg-[#632734]"
                                            : "border-[#1D1D1D]/35 group-hover:border-[#1D1D1D]"
                                    }`}
                                />
                                <span className="min-w-0">
                                    {option.label}
                                    {option.count !== undefined ? (
                                        <span className="ml-1.5 text-xs tabular-nums text-[#1D1D1D]/30">{option.count}</span>
                                    ) : null}
                                </span>
                            </button>
                        </li>
                    );
                })}
            </ul>
            {rest > 0 || expanded ? (
                <button
                    type="button"
                    onClick={() => setExpanded((current) => !current)}
                    className={`mt-2 font-sans text-sm text-[#1D1D1D]/50 underline-offset-4 hover:text-[#1D1D1D] hover:underline`}
                >
                    {expanded ? "Méně" : `Zobrazit vše (${options.length})`}
                </button>
            ) : null}
        </div>
    );
}

export type ActiveToken = { key: string; label: string; onRemove: () => void };

/** Result count + removable active filters, set on a hairline. */
export function FilterSummary({
    summary,
    tokens,
    onClear,
}: {
    summary: string;
    tokens: ActiveToken[];
    onClear: () => void;
}) {
    return (
        <div className="flex flex-wrap items-baseline gap-x-5 gap-y-2">
            <p className={`font-sans text-sm text-[#1D1D1D]/50`}>{summary}</p>
            {tokens.map((token) => (
                <button
                    key={token.key}
                    type="button"
                    onClick={token.onRemove}
                    className={`font-sans text-sm text-[#1D1D1D] transition-colors hover:text-[#632734]`}
                    aria-label={`Zrušit filtr ${token.label}`}
                >
                    {token.label} <span aria-hidden className={`text-[#1D1D1D]/30`}>×</span>
                </button>
            ))}
            {tokens.length > 1 ? (
                <button
                    type="button"
                    onClick={onClear}
                    className={`font-sans text-sm text-[#1D1D1D]/50 underline underline-offset-4 hover:text-[#1D1D1D]`}
                >
                    Zrušit vše
                </button>
            ) : null}
        </div>
    );
}

/** Count occurrences of values across items, sorted by label (Czech collation). */
export function countOptions(values: string[][], label: (value: string) => string = (value) => value): Option[] {
    const counts = new Map<string, number>();
    for (const list of values) {
        for (const value of new Set(list)) {
            counts.set(value, (counts.get(value) ?? 0) + 1);
        }
    }
    return [...counts.entries()]
        .map(([value, count]) => ({ value, label: label(value), count }))
        .sort((a, b) => a.label.localeCompare(b.label, "cs"));
}

/** Height + fade transition to the content's natural height (grid-rows 0fr → 1fr). */
export function Collapse({ open, children }: { open: boolean; children: React.ReactNode }) {
    return (
        <div
            inert={!open}
            className={`grid transition-[grid-template-rows,opacity] duration-500 ease-soft motion-reduce:transition-none ${
                open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
            }`}
        >
            <div className="min-h-0 overflow-hidden">{children}</div>
        </div>
    );
}
