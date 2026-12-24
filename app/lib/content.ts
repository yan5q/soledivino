import { unstable_cache } from "next/cache";
import {
    defaultCarousel,
    defaultContact,
    defaultFeatured,
    defaultInquirySettings,
    defaultLegalPages,
    defaultProducts,
    defaultSiteImages,
    defaultSiteSettings,
    defaultWineries,
} from "./content-migrate";
import type {
    CarouselItem,
    Contact,
    FeaturedItem,
    InquirySettings,
    LegalPages,
    Product,
    SiteImages,
    SiteSettings,
    Winery,
} from "./content-types";
import { devRead, devWrite, isDevStorageEnabled } from "./dev-storage";
import { getRedis } from "./redis";
import type { CountryId } from "./regions";
import { COUNTRY_ORDER, isCountryId, toRegionSlug } from "./regions";
import { normalizeProducts, normalizeWinery } from "./product-country";
import { findWineBySlug } from "./wine-slug";

const KEYS = {
    products: "content:products",
    carousel: "content:carousel",
    featured: "content:featured",
    contact: "content:contact",
    inquirySettings: "content:inquiry-settings",
    wineries: "content:wineries",
    legalPages: "content:legal-pages",
    siteSettings: "content:site-settings",
    siteImages: "content:site-images",
} as const;

async function readJson<T>(key: string): Promise<T | null> {
    const redis = getRedis();

    if (redis) {
        try {
            return await redis.get<T>(key);
        } catch {
            return null;
        }
    }

    if (isDevStorageEnabled()) {
        return devRead<T>(key);
    }

    return null;
}

async function writeJson(key: string, value: unknown): Promise<void> {
    const redis = getRedis();

    if (redis) {
        await redis.set(key, value);
        return;
    }

    if (isDevStorageEnabled()) {
        await devWrite(key, value);
        return;
    }

    throw new Error(
        "Redis není nakonfigurován. Připojte Upstash/KV úložiště ve Vercelu (KV_REST_API_URL + KV_REST_API_TOKEN).",
    );
}

async function fetchProducts(): Promise<Product[]> {
    const stored = await readJson<Product[]>(KEYS.products);
    const products = normalizeProducts(stored ?? defaultProducts());

    // Backfill Redis/dev storage when legacy products lack a valid country id.
    const needsBackfill =
        Boolean(stored) &&
        stored!.some((product) => !product.country || !isCountryId(product.country));

    if (needsBackfill) {
        try {
            await writeJson(KEYS.products, products);
        } catch {
            // Read path must stay resilient if storage is read-only.
        }
    }

    return products;
}

async function fetchCarousel(): Promise<CarouselItem[]> {
    const stored = await readJson<CarouselItem[]>(KEYS.carousel);
    return stored ?? defaultCarousel();
}

async function fetchFeatured(): Promise<FeaturedItem[]> {
    const stored = await readJson<FeaturedItem[]>(KEYS.featured);
    return stored ?? defaultFeatured();
}

async function fetchContact(): Promise<Contact> {
    const stored = await readJson<Partial<Contact>>(KEYS.contact);
    const defaults = defaultContact();
    if (!stored) return defaults;
    return {
        ...defaults,
        ...stored,
        orderSteps:
            Array.isArray(stored.orderSteps) && stored.orderSteps.length > 0
                ? stored.orderSteps
                : defaults.orderSteps,
    };
}

async function fetchInquirySettings(): Promise<InquirySettings> {
    const stored = await readJson<Partial<InquirySettings>>(KEYS.inquirySettings);
    return { ...defaultInquirySettings(), ...(stored ?? {}) };
}

async function fetchLegalPages(): Promise<LegalPages> {
    const stored = await readJson<Partial<LegalPages>>(KEYS.legalPages);
    const defaults = defaultLegalPages();
    return {
        gdpr: { ...defaults.gdpr, ...(stored?.gdpr ?? {}) },
        terms: { ...defaults.terms, ...(stored?.terms ?? {}) },
    };
}

async function fetchSiteImages(): Promise<SiteImages> {
    const stored = await readJson<Partial<SiteImages>>(KEYS.siteImages);
    const defaults = defaultSiteImages();
    // Empty values fall back to the bundled defaults.
    const merged = { ...defaults };
    for (const key of Object.keys(defaults) as (keyof SiteImages)[]) {
        if (stored?.[key]) merged[key] = stored[key]!;
    }
    return merged;
}

async function fetchSiteSettings(): Promise<SiteSettings> {
    const stored = await readJson<Partial<SiteSettings>>(KEYS.siteSettings);
    const defaults = defaultSiteSettings();
    return {
        ...defaults,
        ...(stored ?? {}),
        analytics: { ...defaults.analytics, ...(stored?.analytics ?? {}) },
    };
}

async function fetchWineries(): Promise<Winery[]> {
    const stored = await readJson<Winery[]>(KEYS.wineries);
    const wineries = stored ?? defaultWineries();
    return wineries.map(normalizeWinery);
}

/** Public pages serialize whole products to the browser, so the internal price must never leave the server. */
async function fetchPublicProducts(): Promise<Product[]> {
    return (await fetchProducts()).map((product) => {
        const publicProduct = { ...product };
        delete publicProduct.price;
        return publicProduct;
    });
}

/** For public pages: no internal price. Admin and anything that saves products must use getProductsRaw. */
export const getProducts = unstable_cache(fetchPublicProducts, ["content-products-v3"], {
    tags: ["content"],
});

export const getCarousel = unstable_cache(fetchCarousel, ["content-carousel"], {
    tags: ["content"],
});

export const getFeatured = unstable_cache(fetchFeatured, ["content-featured"], {
    tags: ["content"],
});

export const getContact = unstable_cache(fetchContact, ["content-contact-v2"], {
    tags: ["content"],
});

export const getInquirySettings = unstable_cache(fetchInquirySettings, ["content-inquiry-settings-v2"], {
    tags: ["content"],
});

export const getWineries = unstable_cache(fetchWineries, ["content-wineries-v2"], {
    tags: ["content"],
});

export const getLegalPages = unstable_cache(fetchLegalPages, ["content-legal-pages"], {
    tags: ["content"],
});

export const getSiteSettings = unstable_cache(fetchSiteSettings, ["content-site-settings"], {
    tags: ["content"],
});

export const getSiteImages = unstable_cache(fetchSiteImages, ["content-site-images"], {
    tags: ["content"],
});

export async function getSiteImagesRaw(): Promise<SiteImages> {
    return fetchSiteImages();
}

export async function getLegalPagesRaw(): Promise<LegalPages> {
    return fetchLegalPages();
}

export async function getSiteSettingsRaw(): Promise<SiteSettings> {
    return fetchSiteSettings();
}

export async function getProductsRaw(): Promise<Product[]> {
    return fetchProducts();
}

export async function getCarouselRaw(): Promise<CarouselItem[]> {
    return fetchCarousel();
}

export async function getFeaturedRaw(): Promise<FeaturedItem[]> {
    return fetchFeatured();
}

export async function getContactRaw(): Promise<Contact> {
    return fetchContact();
}

export async function getInquirySettingsRaw(): Promise<InquirySettings> {
    return fetchInquirySettings();
}

export async function getWineriesRaw(): Promise<Winery[]> {
    return fetchWineries();
}

export async function writeProducts(products: Product[]): Promise<void> {
    await writeJson(KEYS.products, normalizeProducts(products));
}

export async function writeCarousel(items: CarouselItem[]): Promise<void> {
    await writeJson(KEYS.carousel, items);
}

export async function writeFeatured(items: FeaturedItem[]): Promise<void> {
    await writeJson(KEYS.featured, items);
}

export async function writeContact(contact: Contact): Promise<void> {
    await writeJson(KEYS.contact, contact);
}

export async function writeInquirySettings(settings: InquirySettings): Promise<void> {
    await writeJson(KEYS.inquirySettings, settings);
}

export async function writeWineries(wineries: Winery[]): Promise<void> {
    await writeJson(KEYS.wineries, wineries.map(normalizeWinery));
}

export async function writeLegalPages(pages: LegalPages): Promise<void> {
    await writeJson(KEYS.legalPages, pages);
}

export async function writeSiteImages(images: SiteImages): Promise<void> {
    await writeJson(KEYS.siteImages, images);
}

export async function writeSiteSettings(settings: SiteSettings): Promise<void> {
    await writeJson(KEYS.siteSettings, settings);
}

export function productById(products: Product[], id: string): Product | undefined {
    return products.find((product) => product.id === id);
}

export function productBySlug(products: Product[], slug: string): Product | undefined {
    return findWineBySlug(products, slug);
}

export function wineryBySlug(wineries: Winery[], slug: string): Winery | undefined {
    return wineries.find((winery) => winery.slug === slug);
}

/** Wines linked via Product.winerySlug, plus legacy winery.wineSlugs (deduped). */
export function winesForWinery(winery: Winery, products: Product[]): Product[] {
    const linked = products.filter((wine) => wine.winerySlug === winery.slug);
    const seen = new Set(linked.map((wine) => wine.id));
    const legacy = (winery.wineSlugs ?? [])
        .map((slug) => findWineBySlug(products, slug))
        .filter((wine): wine is Product => Boolean(wine) && !seen.has(wine!.id))
        .filter((wine) => !wine.winerySlug || wine.winerySlug === winery.slug);
    return [...linked, ...legacy];
}

/** Winery for a wine: explicit winerySlug first, then legacy wineSlugs membership. */
export function wineryForWine(wine: Product, wineries: Winery[]): Winery | undefined {
    if (wine.winerySlug) {
        const direct = wineries.find((winery) => winery.slug === wine.winerySlug);
        if (direct) return direct;
    }
    return wineries.find((winery) => (winery.wineSlugs ?? []).includes(wine.slug));
}

/** Map wine id → winery, resolved once for lists. */
export function wineryIndex(products: Product[], wineries: Winery[]): Map<string, Winery> {
    const map = new Map<string, Winery>();
    for (const wine of products) {
        const winery = wineryForWine(wine, wineries);
        if (winery) map.set(wine.id, winery);
    }
    return map;
}

/** Similar wines: shared grape scores highest, then same regione, then same type. */
export function similarWines(
    wine: Product,
    products: Product[],
    exclude: Set<string>,
    limit = 3,
): Product[] {
    const grapes = new Set((wine.grapes ?? []).map((grape) => grape.toLowerCase()));
    return products
        .filter((other) => other.id !== wine.id && !exclude.has(other.id))
        .map((other) => {
            let score = 0;
            for (const grape of other.grapes ?? []) {
                if (grapes.has(grape.toLowerCase())) score += 3;
            }
            if (other.country === wine.country && other.regione === wine.regione) score += 2;
            if (other.type === wine.type) score += 1;
            return { other, score };
        })
        .filter((entry) => entry.score >= 2)
        .sort((a, b) => b.score - a.score)
        .slice(0, limit)
        .map((entry) => entry.other);
}

/** Flat counts by region slug (legacy / Italy-only helpers). */
export function regionCounts(products: Product[]): Record<string, number> {
    const counts: Record<string, number> = {};
    for (const wine of products) {
        const slug = toRegionSlug(wine.regione);
        counts[slug] = (counts[slug] ?? 0) + 1;
    }
    return counts;
}

/** Wine counts keyed by country, then region slug. */
export function countryRegionCounts(
    products: Product[],
): Record<CountryId, Record<string, number>> {
    const counts = Object.fromEntries(COUNTRY_ORDER.map((id) => [id, {}])) as Record<
        CountryId,
        Record<string, number>
    >;

    for (const wine of products) {
        const country = wine.country ?? "italy";
        if (!counts[country]) {
            counts[country] = {};
        }
        const slug = toRegionSlug(wine.regione);
        counts[country][slug] = (counts[country][slug] ?? 0) + 1;
    }

    return counts;
}

export function countryWineCounts(products: Product[]): Record<CountryId, number> {
    const counts = Object.fromEntries(COUNTRY_ORDER.map((id) => [id, 0])) as Record<
        CountryId,
        number
    >;

    for (const wine of products) {
        const country = wine.country ?? "italy";
        if (country in counts) {
            counts[country] += 1;
        }
    }

    return counts;
}
