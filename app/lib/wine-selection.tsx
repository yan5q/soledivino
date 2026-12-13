"use client";

import { createContext, useCallback, useContext, useMemo, useState, useSyncExternalStore } from "react";
import { DEFAULT_BOTTLE_FORMAT } from "./content-types";

/** One line of the inquiry: a wine in a given bottle format with a quantity. */
export type SelectedWine = {
    slug: string;
    /** Display name, kept as a fallback when the wine leaves the catalog. */
    name: string;
    format: string;
    quantity: number;
};

export const MAX_QUANTITY = 999;

/** Optional visuals for the "added" notification. */
export type AddableWine = { slug: string; name: string; image?: string; color?: string };

export type AddedNotice = {
    id: number;
    slug: string;
    name: string;
    image?: string;
    color?: string;
    format: string;
    quantity: number;
};

type WineSelectionContextValue = {
    lastAdded: AddedNotice | null;
    dismissAdded: () => void;
    selectedWines: SelectedWine[];
    totalBottles: number;
    addWine: (wine: AddableWine, format?: string, quantity?: number, options?: { notify?: boolean }) => void;
    setQuantity: (slug: string, format: string, quantity: number) => void;
    removeWine: (slug: string, format: string) => void;
    clearWines: () => void;
    quantityOf: (slug: string, format: string) => number;
    isSelected: (slug: string) => boolean;
};

const STORAGE_KEY = "soledivino-selected-wines";
const EMPTY_WINES: SelectedWine[] = [];

const WineSelectionContext = createContext<WineSelectionContextValue | null>(null);

const listeners = new Set<() => void>();

let cachedRaw: string | null | undefined;
let cachedSnapshot: SelectedWine[] = EMPTY_WINES;

function emitChange() {
    for (const listener of listeners) {
        listener();
    }
}

function subscribe(listener: () => void) {
    listeners.add(listener);

    const handleStorage = (event: StorageEvent) => {
        if (event.key === STORAGE_KEY) {
            cachedRaw = undefined;
            listener();
        }
    };

    window.addEventListener("storage", handleStorage);

    return () => {
        listeners.delete(listener);
        window.removeEventListener("storage", handleStorage);
    };
}

export function clampQuantity(value: number): number {
    if (!Number.isFinite(value)) return 1;
    return Math.min(MAX_QUANTITY, Math.max(0, Math.round(value)));
}

/** Accepts the current shape and the legacy `{ name, slug }` shape. */
function sanitize(raw: unknown): SelectedWine[] {
    if (!Array.isArray(raw)) return EMPTY_WINES;
    const out: SelectedWine[] = [];
    for (const item of raw) {
        if (!item || typeof item !== "object") continue;
        const record = item as Record<string, unknown>;
        const slug = typeof record.slug === "string" ? record.slug : "";
        if (!slug) continue;
        const name = typeof record.name === "string" ? record.name : slug;
        const format =
            typeof record.format === "string" && record.format.trim()
                ? record.format
                : DEFAULT_BOTTLE_FORMAT;
        const quantity = clampQuantity(typeof record.quantity === "number" ? record.quantity : 1);
        if (quantity < 1) continue;
        const existing = out.find((wine) => wine.slug === slug && wine.format === format);
        if (existing) {
            existing.quantity = clampQuantity(existing.quantity + quantity);
        } else {
            out.push({ slug, name, format, quantity });
        }
    }
    return out;
}

function readStoredWines(): SelectedWine[] {
    if (typeof window === "undefined") {
        return EMPTY_WINES;
    }

    try {
        const raw = window.localStorage.getItem(STORAGE_KEY);

        if (raw === cachedRaw) {
            return cachedSnapshot;
        }

        cachedRaw = raw;
        cachedSnapshot = raw ? sanitize(JSON.parse(raw)) : EMPTY_WINES;
        return cachedSnapshot;
    } catch {
        cachedRaw = null;
        cachedSnapshot = EMPTY_WINES;
        return cachedSnapshot;
    }
}

function writeStoredWines(wines: SelectedWine[]) {
    const serialized = JSON.stringify(wines);
    window.localStorage.setItem(STORAGE_KEY, serialized);
    cachedRaw = serialized;
    cachedSnapshot = wines;
    emitChange();
}

export function WineSelectionProvider({ children }: { children: React.ReactNode }) {
    const selectedWines = useSyncExternalStore(subscribe, readStoredWines, () => EMPTY_WINES);
    const [lastAdded, setLastAdded] = useState<AddedNotice | null>(null);
    const dismissAdded = useCallback(() => setLastAdded(null), []);

    const setQuantity = useCallback((slug: string, format: string, quantity: number) => {
        const next = clampQuantity(quantity);
        const current = readStoredWines();
        if (next < 1) {
            writeStoredWines(current.filter((wine) => !(wine.slug === slug && wine.format === format)));
            return;
        }
        writeStoredWines(
            current.map((wine) =>
                wine.slug === slug && wine.format === format ? { ...wine, quantity: next } : wine,
            ),
        );
    }, []);

    const addWine = useCallback(
        (wine: AddableWine, format = DEFAULT_BOTTLE_FORMAT, quantity = 1, options?: { notify?: boolean }) => {
            if (options?.notify !== false) {
                setLastAdded({
                    id: Date.now(),
                    slug: wine.slug,
                    name: wine.name,
                    image: wine.image,
                    color: wine.color,
                    format,
                    quantity,
                });
            }
            const current = readStoredWines();
            const existing = current.find((item) => item.slug === wine.slug && item.format === format);
            if (existing) {
                writeStoredWines(
                    current.map((item) =>
                        item === existing
                            ? { ...item, quantity: clampQuantity(item.quantity + quantity) }
                            : item,
                    ),
                );
                return;
            }
            writeStoredWines([
                ...current,
                { slug: wine.slug, name: wine.name, format, quantity: Math.max(1, clampQuantity(quantity)) },
            ]);
        },
        [],
    );

    const removeWine = useCallback((slug: string, format: string) => {
        const current = readStoredWines();
        writeStoredWines(current.filter((wine) => !(wine.slug === slug && wine.format === format)));
    }, []);

    const clearWines = useCallback(() => {
        writeStoredWines([]);
    }, []);

    const quantityOf = useCallback(
        (slug: string, format: string) =>
            selectedWines.find((wine) => wine.slug === slug && wine.format === format)?.quantity ?? 0,
        [selectedWines],
    );

    const isSelected = useCallback(
        (slug: string) => selectedWines.some((wine) => wine.slug === slug),
        [selectedWines],
    );

    const totalBottles = useMemo(
        () => selectedWines.reduce((sum, wine) => sum + wine.quantity, 0),
        [selectedWines],
    );

    const value = useMemo(
        () => ({
            lastAdded,
            dismissAdded,
            selectedWines,
            totalBottles,
            addWine,
            setQuantity,
            removeWine,
            clearWines,
            quantityOf,
            isSelected,
        }),
        [lastAdded, dismissAdded, selectedWines, totalBottles, addWine, setQuantity, removeWine, clearWines, quantityOf, isSelected],
    );

    return <WineSelectionContext.Provider value={value}>{children}</WineSelectionContext.Provider>;
}

export function useWineSelection() {
    const context = useContext(WineSelectionContext);

    if (!context) {
        throw new Error("useWineSelection must be used within WineSelectionProvider");
    }

    return context;
}

export function bottlesLabel(count: number): string {
    if (count === 1) return "1 lahev";
    if (count >= 2 && count <= 4) return `${count} lahve`;
    return `${count} lahví`;
}
