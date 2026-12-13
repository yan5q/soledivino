import type { CountryId } from "./regions";

export type WineType = "red" | "white" | "rose" | "sparkling" | "orange";

export type ProductionStyle = "traditional" | "modern";

export type NaturalCategory =
    | "classic"
    | "low-intervention"
    | "natural"
    | "biodynamic"
    | "orange";

export type Sweetness = "dry" | "off-dry" | "semi-sweet" | "sweet";

/** Known sub types; free text is allowed too. */
export type WineSubType = "pet-nat" | "metodo-classico" | "col-fondo" | "macerated" | (string & {});

export type Availability = "in_stock" | "on_request";

export type { CountryId };

export type Product = {
    id: string;
    slug: string;
    name: string;
    /** Country id (= countrySlug), e.g. "italy". Czech label lives in `region`. */
    country: CountryId;
    /** Czech country label shown on cards, e.g. "Itálie". */
    region: string;
    regione: string;
    type: WineType;
    color: string;
    image: string;
    description: string;
    /** null = not verified for this vintage yet. */
    alcohol: string | null;
    volume: string;
    vintage: string;
    aroma?: string;
    tasteProfile?: string;
    finish?: string;
    terroir?: string;
    winemaker?: string;
    productionStyle?: ProductionStyle;
    productionStyleNote?: string;
    naturalCategory?: NaturalCategory;
    winemakerPhilosophy?: string;
    emotionalTrace?: string;
    pairing?: string;
    // Catalog links & metadata
    winerySlug?: string;
    grapes?: string[];
    appellation?: string;
    sweetness?: Sweetness;
    subType?: WineSubType;
    isFeatured?: boolean;
    allergens?: string;
    servingTemp?: string;
    agingPotential?: string;
    certifications?: string[];
    awards?: string[];
    bottleFormats?: string[];
    editionNote?: string;
    availability?: Availability;
    /** Internal only — never rendered on the public site. */
    price?: string;
    searchKeywords?: string[];
};

export type CarouselItem = {
    id: string;
    name: string;
    description: string;
    color: string;
    image: string;
    productSlug: string;
};

export type FeaturedItem = {
    id: string;
    name: string;
    description: string;
    image: string;
    productSlug: string;
};

export type OrderStep = {
    title: string;
    text: string;
};

export type Contact = {
    /** Company / operator name. */
    name: string;
    email: string;
    phone: string;
    /** Registered seat (sídlo). */
    address: string;
    ico: string;
    dic: string;
    /** Commercial register entry, e.g. "C 12345 vedená u Městského soudu v Praze". */
    registry: string;
    intro: string;
    responseTime: string;
    orderSteps: OrderStep[];
    b2bTitle: string;
    b2bText: string;
};

export type InquirySettings = {
    enabled: boolean;
    recipientEmail: string;
    subject: string;
    successMessage: string;
    disabledMessage: string;
    contactSubject: string;
    contactSuccessMessage: string;
};

export type LegalPage = {
    title: string;
    body: string;
    updatedAt: string;
};

export type LegalPages = {
    gdpr: LegalPage;
    terms: LegalPage;
};

export type AnalyticsProvider = "none" | "plausible" | "umami" | "ga4";

export type SiteSettings = {
    ageGateEnabled: boolean;
    analytics: {
        provider: AnalyticsProvider;
        plausibleDomain: string;
        plausibleScriptSrc: string;
        umamiWebsiteId: string;
        umamiScriptSrc: string;
        ga4MeasurementId: string;
    };
};

/** Every fixed image on the public site, replaceable in admin. */
export type SiteImages = {
    homeHero: string;
    philosophy: string;
    /** Background behind the bottle on a wine detail (when the winery has no hero photo). */
    wineDetailHero: string;
    /** Fallbacks used by import / new records without a photo. */
    winePlaceholder: string;
    wineryTilePlaceholder: string;
    wineryHeroPlaceholder: string;
};

export type Winery = {
    id: string;
    slug: string;
    name: string;
    /** Czech country label, e.g. "Itálie". */
    country: string;
    /** Country id matching Product.country, e.g. "italy". */
    countrySlug?: CountryId;
    regione?: string;
    subregion?: string;
    description: string;
    logo?: string;
    tileImage: string;
    heroImage: string;
    galleryImages?: string[];
    winemaker?: string;
    philosophy?: string;
    website?: string;
    certifications?: string[];
    awards?: string[];
    availability?: Availability;
    searchKeywords?: string[];
    /** @deprecated Wines link via Product.winerySlug. Kept for legacy data. */
    wineSlugs: string[];
};

export const WINE_TYPE_LABELS: Record<WineType, string> = {
    red: "Červené víno",
    white: "Bílé víno",
    rose: "Růžové víno",
    sparkling: "Šumivé víno",
    orange: "Oranžové víno",
};

export const WINE_TYPE_SHORT_LABELS: Record<WineType, string> = {
    red: "Červené",
    white: "Bílé",
    rose: "Růžové",
    sparkling: "Šumivé",
    orange: "Oranžové / macerované",
};

export const PRODUCTION_STYLE_LABELS: Record<ProductionStyle, string> = {
    traditional: "Tradiční",
    modern: "Moderní",
};

export const NATURAL_CATEGORY_LABELS: Record<NaturalCategory, string> = {
    classic: "Klasické",
    "low-intervention": "Nízká intervence",
    natural: "Naturál",
    biodynamic: "Biodynamické",
    orange: "Orange / macerované",
};

export const SWEETNESS_LABELS: Record<Sweetness, string> = {
    dry: "Suché",
    "off-dry": "Polosuché",
    "semi-sweet": "Polosladké",
    sweet: "Sladké",
};

export const SUB_TYPE_LABELS: Record<string, string> = {
    "pet-nat": "Pet-Nat",
    "metodo-classico": "Metodo classico",
    "col-fondo": "Col fondo",
    macerated: "Macerované",
};

export const AVAILABILITY_LABELS: Record<Availability, string> = {
    in_stock: "Skladem",
    on_request: "Na vyžádání",
};

export const DEFAULT_BOTTLE_FORMAT = "0,75 l";
export const DEFAULT_ALLERGENS = "Obsahuje siřičitany";

export function subTypeLabel(value: string): string {
    return SUB_TYPE_LABELS[value] ?? value;
}

export function bottleFormatsOf(wine: Pick<Product, "bottleFormats">): string[] {
    return wine.bottleFormats && wine.bottleFormats.length > 0
        ? wine.bottleFormats
        : [DEFAULT_BOTTLE_FORMAT];
}
