import {
    getCarouselRaw,
    getContactRaw,
    getFeaturedRaw,
    getInquirySettingsRaw,
    getLegalPagesRaw,
    getProductsRaw,
    getSiteImagesRaw,
    getSiteSettingsRaw,
    getWineriesRaw,
} from "./content";
import { listInquiries } from "./inquiries";

/** Exportable datasets, keyed by URL slug. Wine/winery exports are plain arrays so they re-import as-is. */
export const EXPORTS = {
    poptavky: { label: "Poptávky", load: listInquiries },
    vina: { label: "Vína", load: getProductsRaw },
    vinarstvi: { label: "Vinařství", load: getWineriesRaw },
    carousel: { label: "Carousel", load: getCarouselRaw },
    "nas-vyber": { label: "Náš výběr", load: getFeaturedRaw },
    kontakt: { label: "Kontakt", load: getContactRaw },
    poptavka: { label: "Poptávka", load: getInquirySettingsRaw },
    pravni: { label: "Právní stránky", load: getLegalPagesRaw },
    obrazky: { label: "Obrázky webu", load: getSiteImagesRaw },
    nastaveni: { label: "Nastavení webu", load: getSiteSettingsRaw },
} as const;

export type ExportKey = keyof typeof EXPORTS;

export const ALL_EXPORT_KEY = "vse";

export function isExportKey(value: string): value is ExportKey {
    return Object.hasOwn(EXPORTS, value);
}

export function exportHref(key: ExportKey | typeof ALL_EXPORT_KEY): string {
    return `/api/admin/export/${key}`;
}

export async function loadExport(key: ExportKey | typeof ALL_EXPORT_KEY): Promise<unknown> {
    if (key !== ALL_EXPORT_KEY) {
        return EXPORTS[key].load();
    }

    const keys = Object.keys(EXPORTS) as ExportKey[];
    const values = await Promise.all(keys.map((k) => EXPORTS[k].load()));
    return {
        exportedAt: new Date().toISOString(),
        ...Object.fromEntries(keys.map((k, i) => [k, values[i]])),
    };
}
