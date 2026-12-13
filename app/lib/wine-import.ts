import type {
    NaturalCategory,
    Product,
    ProductionStyle,
    WineType,
} from "./content-types";
import type { CountryId } from "./regions";
import {
    COUNTRY_DEFINITIONS,
    COUNTRY_ID_TO_ISO2,
    COUNTRY_LABELS,
    COUNTRY_ORDER,
} from "./regions";
import {
    normalizeCertifications,
    optionalList,
    parseAlcohol,
    parseBool,
    resolveAvailability,
    resolveSubType,
    resolveSweetness,
} from "./catalog-fields";
import { DEFAULT_ALLERGENS } from "./content-types";
import { toWineSlug, uniqueSlug } from "./wine-slug";

export const WINE_IMPORT_PLACEHOLDER_IMAGE = "/placeholder-wine.png";
export const WINE_IMPORT_MAX_ITEMS = 300;
export const WINE_IMPORT_MAX_CHARS = 500_000;

const TYPE_COLORS: Record<WineType, string> = {
    red: "#8B2D3D",
    white: "#A18136",
    rose: "#BF8993",
    sparkling: "#B8A15A",
    orange: "#C27A3A",
};

const PRODUCTION_STYLES = new Set<ProductionStyle>(["traditional", "modern"]);
const NATURAL_CATEGORIES = new Set<NaturalCategory>([
    "classic",
    "low-intervention",
    "natural",
    "biodynamic",
    "orange",
]);

export type WineImportIssue = {
    index: number;
    name?: string;
    message: string;
};

export type ParseWineImportResult =
    | { ok: false; error: string }
    | {
          ok: true;
          /** New wines to append. */
          wines: Product[];
          /** Existing wines (same id) with imported changes merged in. */
          updated: Product[];
          skipped: WineImportIssue[];
          failed: WineImportIssue[];
      };

function normalizeKey(value: string): string {
    return value
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "");
}

function asText(value: unknown): string {
    if (typeof value === "string") return value.trim();
    if (typeof value === "number" && Number.isFinite(value)) return String(value);
    return "";
}

function optionalText(value: unknown): string | undefined {
    const text = asText(value);
    return text || undefined;
}

const COUNTRY_ALIASES: Record<string, CountryId> = {};

function addCountryAlias(alias: string, country: CountryId) {
    COUNTRY_ALIASES[normalizeKey(alias)] = country;
}

for (const id of COUNTRY_ORDER) {
    addCountryAlias(id, id);
    addCountryAlias(COUNTRY_LABELS[id], id);
    addCountryAlias(COUNTRY_ID_TO_ISO2[id], id);
}

addCountryAlias("italia", "italy");
addCountryAlias("italien", "italy");
addCountryAlias("it", "italy");
addCountryAlias("deutschland", "germany");
addCountryAlias("de", "germany");
addCountryAlias("german", "germany");
addCountryAlias("osterreich", "austria");
addCountryAlias("oesterreich", "austria");
addCountryAlias("at", "austria");
addCountryAlias("frankreich", "france");
addCountryAlias("francia", "france");
addCountryAlias("fr", "france");
addCountryAlias("espana", "spain");
addCountryAlias("spanien", "spain");
addCountryAlias("es", "spain");
addCountryAlias("pt", "portugal");
addCountryAlias("schweiz", "switzerland");
addCountryAlias("suisse", "switzerland");
addCountryAlias("svizzera", "switzerland");
addCountryAlias("ch", "switzerland");
addCountryAlias("cesko", "czechia");
addCountryAlias("ceska republika", "czechia");
addCountryAlias("czech republic", "czechia");
addCountryAlias("czech", "czechia");
addCountryAlias("cz", "czechia");
addCountryAlias("slovak", "slovakia");
addCountryAlias("slovensko", "slovakia");
addCountryAlias("sk", "slovakia");
addCountryAlias("madarsko", "hungary");
addCountryAlias("magyarorszag", "hungary");
addCountryAlias("hu", "hungary");
addCountryAlias("slovenija", "slovenia");
addCountryAlias("si", "slovenia");
addCountryAlias("hrvatska", "croatia");
addCountryAlias("hr", "croatia");
addCountryAlias("ellada", "greece");
addCountryAlias("hellas", "greece");
addCountryAlias("gr", "greece");
addCountryAlias("romania", "romania");
addCountryAlias("ro", "romania");
addCountryAlias("bulgaria", "bulgaria");
addCountryAlias("bg", "bulgaria");
addCountryAlias("moldova", "moldova");
addCountryAlias("md", "moldova");
addCountryAlias("polska", "poland");
addCountryAlias("pl", "poland");
addCountryAlias("nederland", "netherlands");
addCountryAlias("holland", "netherlands");
addCountryAlias("nl", "netherlands");
addCountryAlias("belgie", "belgium");
addCountryAlias("belgien", "belgium");
addCountryAlias("be", "belgium");
addCountryAlias("danmark", "denmark");
addCountryAlias("dk", "denmark");
addCountryAlias("sverige", "sweden");
addCountryAlias("se", "sweden");
addCountryAlias("norge", "norway");
addCountryAlias("no", "norway");
addCountryAlias("suomi", "finland");
addCountryAlias("fi", "finland");
addCountryAlias("eire", "ireland");
addCountryAlias("ie", "ireland");
addCountryAlias("uk", "united_kingdom");
addCountryAlias("great britain", "united_kingdom");
addCountryAlias("britain", "united_kingdom");
addCountryAlias("england", "united_kingdom");
addCountryAlias("gb", "united_kingdom");
addCountryAlias("srbija", "serbia");
addCountryAlias("rs", "serbia");
addCountryAlias("crna gora", "montenegro");
addCountryAlias("me", "montenegro");
addCountryAlias("bosna", "bosnia");
addCountryAlias("bosnia and herzegovina", "bosnia");
addCountryAlias("ba", "bosnia");
addCountryAlias("makedonija", "north_macedonia");
addCountryAlias("macedonia", "north_macedonia");
addCountryAlias("mk", "north_macedonia");
addCountryAlias("shqiperia", "albania");
addCountryAlias("al", "albania");
addCountryAlias("ukraina", "ukraine");
addCountryAlias("ua", "ukraine");
addCountryAlias("byelorussia", "belarus");
addCountryAlias("by", "belarus");
addCountryAlias("lietuva", "lithuania");
addCountryAlias("lt", "lithuania");
addCountryAlias("latvija", "latvia");
addCountryAlias("lv", "latvia");
addCountryAlias("eesti", "estonia");
addCountryAlias("ee", "estonia");
addCountryAlias("islande", "iceland");
addCountryAlias("is", "iceland");
addCountryAlias("kypros", "cyprus");
addCountryAlias("cy", "cyprus");
addCountryAlias("letzebuerg", "luxembourg");
addCountryAlias("lu", "luxembourg");
addCountryAlias("li", "liechtenstein");
addCountryAlias("ad", "andorra");
addCountryAlias("xk", "kosovo");

const REGION_INDEX = Object.fromEntries(COUNTRY_ORDER.map((id) => [id, new Map()])) as Record<
    CountryId,
    Map<string, string>
>;

function addRegionAlias(country: CountryId, alias: string, canonical: string) {
    REGION_INDEX[country].set(normalizeKey(alias), canonical);
}

for (const country of COUNTRY_ORDER) {
    for (const region of COUNTRY_DEFINITIONS[country].regions) {
        addRegionAlias(country, region, region);
    }
}

const REGION_ALIASES: Partial<Record<CountryId, [string, string][]>> = {
    italy: [
        ["piedmont", "Piemonte"],
        ["piemont", "Piemonte"],
        ["langhe", "Piemonte"],
        ["barolo", "Piemonte"],
        ["barbaresco", "Piemonte"],
        ["roero", "Piemonte"],
        ["aosta", "Valle d'Aosta"],
        ["valledaosta", "Valle d'Aosta"],
        ["valdosta", "Valle d'Aosta"],
        ["lombardy", "Lombardia"],
        ["lombardie", "Lombardia"],
        ["franciacorta", "Lombardia"],
        ["valtellina", "Lombardia"],
        ["trentino", "Trentino-Alto Adige"],
        ["altoadige", "Trentino-Alto Adige"],
        ["sudtirol", "Trentino-Alto Adige"],
        ["southtyrol", "Trentino-Alto Adige"],
        ["benatsko", "Veneto"],
        ["valpolicella", "Veneto"],
        ["amarone", "Veneto"],
        ["soave", "Veneto"],
        ["prosecco", "Veneto"],
        ["friuli", "Friuli-Venezia Giulia"],
        ["friuliveneziagiulia", "Friuli-Venezia Giulia"],
        ["emilia", "Emilia-Romagna"],
        ["emiliaromagna", "Emilia-Romagna"],
        ["tuscany", "Toscana"],
        ["toskansko", "Toscana"],
        ["chianti", "Toscana"],
        ["montalcino", "Toscana"],
        ["brunello", "Toscana"],
        ["bolgheri", "Toscana"],
        ["latium", "Lazio"],
        ["abruzzi", "Abruzzo"],
        ["apulia", "Puglia"],
        ["apulie", "Puglia"],
        ["salento", "Puglia"],
        ["manduria", "Puglia"],
        ["kampanie", "Campania"],
        ["irpinia", "Campania"],
        ["tufo", "Campania"],
        ["taurasi", "Campania"],
        ["sicily", "Sicilia"],
        ["sicilie", "Sicilia"],
        ["etna", "Sicilia"],
        ["sardinia", "Sardegna"],
        ["sardinie", "Sardegna"],
    ],
    germany: [
        ["mosel", "Rheinland-Pfalz"],
        ["pfalz", "Rheinland-Pfalz"],
        ["palatinate", "Rheinland-Pfalz"],
        ["rheinhessen", "Rheinland-Pfalz"],
        ["nahe", "Rheinland-Pfalz"],
        ["ahr", "Rheinland-Pfalz"],
        ["rheingau", "Hessen"],
        ["franken", "Bayern"],
        ["franconia", "Bayern"],
        ["bavaria", "Bayern"],
        ["baden", "Baden-Württemberg"],
        ["wurttemberg", "Baden-Württemberg"],
        ["saaleunstrut", "Sachsen-Anhalt"],
        ["saxony", "Sachsen"],
    ],
    austria: [
        ["vienna", "Wien"],
        ["videň", "Wien"],
        ["styria", "Steiermark"],
        ["styrsko", "Steiermark"],
        ["wachau", "Niederösterreich"],
        ["kamptal", "Niederösterreich"],
        ["kremstal", "Niederösterreich"],
        ["weinviertel", "Niederösterreich"],
        ["carinthia", "Kärnten"],
        ["tyrol", "Tirol"],
        ["tyrolsko", "Tirol"],
    ],
    france: [
        ["provence", "Provence-Alpes-Côte d'Azur"],
        ["paca", "Provence-Alpes-Côte d'Azur"],
        ["cotedazur", "Provence-Alpes-Côte d'Azur"],
        ["bandol", "Provence-Alpes-Côte d'Azur"],
        ["bordeaux", "Nouvelle-Aquitaine"],
        ["rhone", "Auvergne-Rhône-Alpes"],
        ["rhonealpes", "Auvergne-Rhône-Alpes"],
        ["cotesdurhone", "Auvergne-Rhône-Alpes"],
        ["burgundy", "Bourgogne-Franche-Comté"],
        ["bourgogne", "Bourgogne-Franche-Comté"],
        ["beaune", "Bourgogne-Franche-Comté"],
        ["chablis", "Bourgogne-Franche-Comté"],
        ["beaujolais", "Auvergne-Rhône-Alpes"],
        ["champagne", "Grand Est"],
        ["alsace", "Grand Est"],
        ["languedoc", "Occitanie"],
        ["roussillon", "Occitanie"],
        ["loire", "Centre-Val de Loire"],
        ["sancerre", "Centre-Val de Loire"],
        ["corsica", "Corse"],
        ["korsika", "Corse"],
        ["iledefrance", "Île-de-France"],
    ],
};

for (const country of COUNTRY_ORDER) {
    for (const [alias, canonical] of REGION_ALIASES[country] ?? []) {
        if (!REGION_INDEX[country].has(normalizeKey(alias))) {
            addRegionAlias(country, alias, canonical);
        }
    }
}

export function resolveCountry(value: unknown): CountryId | null {
    const key = normalizeKey(asText(value));
    return key ? (COUNTRY_ALIASES[key] ?? null) : null;
}

export function resolveRegion(country: CountryId, value: unknown): string | null {
    const key = normalizeKey(asText(value));
    if (!key) return null;
    return REGION_INDEX[country].get(key) ?? null;
}

export function inferCountryFromRegion(value: unknown): CountryId | null {
    const key = normalizeKey(asText(value));
    if (!key) return null;

    const matches: CountryId[] = [];
    for (const country of COUNTRY_ORDER) {
        if (REGION_INDEX[country].has(key)) {
            matches.push(country);
        }
    }

    return matches.length === 1 ? matches[0] : null;
}

function resolveType(value: unknown, name: string): WineType | null {
    const key = normalizeKey(asText(value));
    if (!key) {
        return inferTypeFromName(name);
    }

    if (["red", "cervene", "cervenavino", "rosso", "rouge", "rot", "tinto"].includes(key)) {
        return "red";
    }
    if (["white", "bile", "bilevino", "bianco", "blanc", "weiss", "whitewine"].includes(key)) {
        return "white";
    }
    if (["rose", "ruzove", "ruzovevino", "rosato", "rosé", "pink"].includes(key)) {
        return "rose";
    }
    if (["sparkling", "sumive", "sumivevino", "spumante", "frizzante", "sekt", "petnat", "perlive"].includes(key)) {
        return "sparkling";
    }
    if (["orange", "oranzove", "oranzovevino", "macerated", "macerovane", "amber"].includes(key)) {
        return "orange";
    }

    return null;
}

function inferTypeFromName(name: string): WineType | null {
    const lower = name.toLowerCase();
    if (lower.includes("rosato") || lower.includes("rosé") || lower.includes("rose")) {
        return "rose";
    }
    if (
        lower.includes("soave") ||
        lower.includes("falanghina") ||
        lower.includes("vermentino") ||
        lower.includes("greco") ||
        lower.includes("lugana") ||
        lower.includes("chardonnay") ||
        lower.includes("riesling") ||
        lower.includes("gruner") ||
        lower.includes("grüner") ||
        lower.includes("sauvignon")
    ) {
        return "white";
    }
    return null;
}

function resolveProductionStyle(value: unknown): ProductionStyle | undefined {
    const key = normalizeKey(asText(value));
    if (!key) return undefined;
    if (["traditional", "tradicni", "classico", "classic"].includes(key)) return "traditional";
    if (["modern", "moderni"].includes(key)) return "modern";
    return PRODUCTION_STYLES.has(key as ProductionStyle) ? (key as ProductionStyle) : undefined;
}

function resolveNaturalCategory(value: unknown): NaturalCategory | undefined {
    const key = normalizeKey(asText(value));
    if (!key) return undefined;
    if (["classic", "klasicke", "konvencni"].includes(key)) return "classic";
    if (
        ["lowintervention", "nizkaintervence", "minimalintervention", "minimaleintervento"].includes(
            key,
        )
    ) {
        return "low-intervention";
    }
    if (["natural", "naturalni", "naturale"].includes(key)) return "natural";
    if (["biodynamic", "biodynamicke", "biodinamico"].includes(key)) return "biodynamic";
    if (["orange", "macerovane", "amber", "skincontact"].includes(key)) return "orange";
    return NATURAL_CATEGORIES.has(key as NaturalCategory) ? (key as NaturalCategory) : undefined;
}

function resolveColor(value: unknown, type: WineType): string {
    const text = asText(value);
    if (/^#[0-9a-fA-F]{6}$/.test(text)) return text;
    return TYPE_COLORS[type];
}

function extractJson(raw: string): string {
    const trimmed = raw.trim().replace(/^\uFEFF/, "");
    const fenced = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
    const body = (fenced ? fenced[1] : trimmed).trim();

    const startArr = body.indexOf("[");
    const startObj = body.indexOf("{");

    if (startArr === -1 && startObj === -1) {
        return body;
    }

    if (startArr !== -1 && (startObj === -1 || startArr < startObj)) {
        const end = body.lastIndexOf("]");
        return end > startArr ? body.slice(startArr, end + 1) : body;
    }

    const end = body.lastIndexOf("}");
    return end > startObj ? body.slice(startObj, end + 1) : body;
}

function asWineList(data: unknown): unknown[] | null {
    if (Array.isArray(data)) return data;
    if (data && typeof data === "object") {
        const record = data as Record<string, unknown>;
        if (Array.isArray(record.wines)) return record.wines;
        if (typeof record.name === "string") return [data];
    }
    return null;
}

function allowedRegionsHint(country: CountryId): string {
    return COUNTRY_DEFINITIONS[country].regions.join(", ");
}

export function parseWineImportPayload(
    raw: string,
    existing: Product[],
    placeholderImage: string = WINE_IMPORT_PLACEHOLDER_IMAGE,
): ParseWineImportResult {
    if (!raw.trim()) {
        return { ok: false, error: "Vložte JSON nebo nahrajte soubor." };
    }

    if (raw.length > WINE_IMPORT_MAX_CHARS) {
        return { ok: false, error: "Soubor je příliš velký." };
    }

    let data: unknown;
    try {
        data = JSON.parse(extractJson(raw));
    } catch {
        return { ok: false, error: "JSON se nepodařilo přečíst. Zkontrolujte čárky a uvozovky." };
    }

    const items = asWineList(data);
    if (!items) {
        return {
            ok: false,
            error: "Očekává se pole vín, nebo objekt s klíčem \"wines\".",
        };
    }

    if (items.length === 0) {
        return { ok: false, error: "Soubor neobsahuje žádné víno." };
    }

    if (items.length > WINE_IMPORT_MAX_ITEMS) {
        return {
            ok: false,
            error: `Najednou lze importovat nejvýše ${WINE_IMPORT_MAX_ITEMS} vín.`,
        };
    }

    const existingBySlug = new Map(existing.map((wine) => [wine.slug || toWineSlug(wine.name), wine]));
    const takenSlugs = new Set(existingBySlug.keys());
    const seenSlugs = new Set<string>();
    const wines: Product[] = [];
    const updated: Product[] = [];
    const skipped: WineImportIssue[] = [];
    const failed: WineImportIssue[] = [];

    items.forEach((item, index) => {
        const record = item && typeof item === "object" ? (item as Record<string, unknown>) : null;
        const name = asText(record?.name);

        if (!record || !name) {
            failed.push({ index, message: "Chybí název vína (name)." });
            return;
        }

        const description = asText(record.description);
        if (!description) {
            failed.push({ index, name, message: "Chybí popis (description)." });
            return;
        }

        const country =
            resolveCountry(record.country) ?? inferCountryFromRegion(record.regione);
        if (!country) {
            failed.push({
                index,
                name,
                message: `Neznámá země (country). Použijte jednu z: ${COUNTRY_ORDER.join(", ")}.`,
            });
            return;
        }

        const regione = resolveRegion(country, record.regione);
        if (!regione) {
            failed.push({
                index,
                name,
                message: `Neznámý region (regione) pro ${COUNTRY_LABELS[country]}. Povolené: ${allowedRegionsHint(country)}.`,
            });
            return;
        }

        const type = resolveType(record.type, name);
        if (!type) {
            failed.push({
                index,
                name,
                message: "Neznámý typ (type). Použijte red, white, rose, sparkling nebo orange.",
            });
            return;
        }

        const baseSlug = toWineSlug(asText(record.slug) || name);
        if (!baseSlug) {
            failed.push({ index, name, message: "Z názvu nelze vytvořit odkaz (slug)." });
            return;
        }

        const winerySlug = optionalText(record.winerySlug)
            ? toWineSlug(asText(record.winerySlug))
            : undefined;
        const explicitSlug = Boolean(asText(record.slug));

        // Same slug in the catalog = update, unless it clearly belongs to another winery
        // (e.g. two wineries both make a "Barolo") — then prefix with the winery slug.
        let slug = baseSlug;
        let target = existingBySlug.get(slug);
        if (
            !explicitSlug &&
            target &&
            winerySlug &&
            target.winerySlug &&
            target.winerySlug !== winerySlug
        ) {
            slug = uniqueSlug(baseSlug, takenSlugs, winerySlug);
            target = existingBySlug.get(slug);
        }

        if (seenSlugs.has(slug)) {
            if (!explicitSlug && winerySlug) {
                slug = uniqueSlug(baseSlug, takenSlugs, winerySlug);
                target = existingBySlug.get(slug);
            } else {
                skipped.push({ index, name, message: "Duplicitní slug v importním souboru." });
                return;
            }
        }

        seenSlugs.add(slug);
        takenSlugs.add(slug);

        const region =
            optionalText(record.region) ?? COUNTRY_LABELS[country];

        const imported: Product = {
            id: target?.id ?? crypto.randomUUID(),
            slug,
            name,
            country,
            region,
            regione,
            type,
            color: asText(record.color) ? resolveColor(record.color, type) : (target?.color ?? TYPE_COLORS[type]),
            image: optionalText(record.image) ?? target?.image ?? placeholderImage,
            description,
            // Missing key on update keeps the stored value; explicit null / "xx%" clears it.
            alcohol: "alcohol" in record ? parseAlcohol(record.alcohol) : (target?.alcohol ?? null),
            volume: optionalText(record.volume) ?? target?.volume ?? "0,75 l",
            // Never invent a vintage: "NV" for non-vintage, empty when unknown.
            vintage: optionalText(record.vintage) ?? target?.vintage ?? "",
            aroma: optionalText(record.aroma),
            tasteProfile: optionalText(record.tasteProfile),
            finish: optionalText(record.finish),
            terroir: optionalText(record.terroir),
            winemaker: optionalText(record.winemaker),
            productionStyle: resolveProductionStyle(record.productionStyle),
            productionStyleNote: optionalText(record.productionStyleNote),
            naturalCategory: resolveNaturalCategory(record.naturalCategory),
            winemakerPhilosophy: optionalText(record.winemakerPhilosophy),
            emotionalTrace: optionalText(record.emotionalTrace),
            pairing: optionalText(record.pairing),
            winerySlug,
            grapes: optionalList(record.grapes),
            appellation: optionalText(record.appellation),
            sweetness: resolveSweetness(record.sweetness),
            subType:
                resolveSubType(record.subType) ??
                (["petnat", "macerated", "macerovane"].includes(normalizeKey(asText(record.type)))
                    ? resolveSubType(record.type)
                    : undefined),
            isFeatured: record.isFeatured === undefined ? undefined : parseBool(record.isFeatured),
            allergens: optionalText(record.allergens) ?? DEFAULT_ALLERGENS,
            servingTemp: optionalText(record.servingTemp),
            agingPotential: optionalText(record.agingPotential),
            certifications: normalizeCertifications(record.certifications),
            awards: optionalList(record.awards),
            bottleFormats: optionalList(record.bottleFormats),
            editionNote: optionalText(record.editionNote),
            availability: resolveAvailability(record.availability),
            price: optionalText(record.price),
            searchKeywords: optionalList(record.searchKeywords),
        };

        if (target) {
            updated.push(imported);
        } else {
            wines.push(imported);
        }
    });

    return { ok: true, wines, updated, skipped, failed };
}

export const WINE_IMPORT_EXAMPLE_SPARKLING = {
    name: "Ex-Voto 171",
    slug: "tre-mi-la-ex-voto-171",
    winerySlug: "tre-mi-la",
    country: "italy",
    region: "Itálie",
    regione: "Emilia-Romagna",
    type: "sparkling",
    subType: "pet-nat",
    grapes: ["Lambrusco di Sorbara"],
    sweetness: "dry",
    alcohol: null,
    vintage: "NV",
    editionNote: "Limitovaná edice 350 lahví",
    availability: "on_request",
    certifications: ["Naturální"],
    allergens: "Obsahuje siřičitany",
    servingTemp: "8–10 °C",
    description: "Jemně perlivé, nefiltrované víno dokvašené v lahvi. Svěží, suché, s tóny lesních jahod.",
    naturalCategory: "natural",
    searchKeywords: ["petnat", "pet nat", "sumive", "šumivé", "lambrusco", "tremila"],
};

export const WINE_IMPORT_EXAMPLE = {
    name: "Barolo Bussia",
    slug: "giovanni-rosso-barolo-bussia",
    winerySlug: "giovanni-rosso",
    country: "italy",
    region: "Itálie",
    regione: "Piemonte",
    appellation: "Barolo DOCG",
    type: "red",
    grapes: ["Nebbiolo"],
    sweetness: "dry",
    alcohol: "14%",
    volume: "0,75 l",
    vintage: "2019",
    bottleFormats: ["0,75 l", "Magnum 1,5 l"],
    availability: "in_stock",
    isFeatured: true,
    certifications: ["Bio"],
    awards: ["Tre Bicchieri"],
    allergens: "Obsahuje siřičitany",
    servingTemp: "16–18 °C",
    agingPotential: "15+ let",
    description:
        "Robustní a harmonické Barolo s jasnou minerálností a hlubokými tóny červeného ovoce.",
    aroma: "Třešně, fialky, růže a jemný kouř s nádechem tabáku.",
    tasteProfile: "Plné, strukturované tělo s jemnými tříslovinami a minerální páteří.",
    finish: "Dlouhý, vyvážený závěr s přetrvávající mineralitou.",
    terroir: "Vinice Bussia v srdci Barola — jílovito-vápencové půdy a chladnější mikroklima.",
    winemaker:
        "Rodinné vinařství pečující o historické parcely v Bussii, s důrazem na Nebbiolo.",
    winemakerPhilosophy:
        "Méně je více: respekt k ročníku, ruční sklizeň a víno, které má čas ukázat charakter místa.",
    productionStyle: "traditional",
    productionStyleNote: "Klasická fermentace, dlouhá macerace a zrání ve velkých dubových sudech.",
    naturalCategory: "low-intervention",
    pairing: "Hovězí ragú, houbové risotto, zralé sýry a pečená zvěřina.",
    emotionalTrace: "Tiché, noblesní víno k pomalému večeru.",
    searchKeywords: ["nebbiolo", "barolo", "magnum", "piemont"],
};

export function getWineImportExampleJson(): string {
    return `${JSON.stringify([WINE_IMPORT_EXAMPLE, WINE_IMPORT_EXAMPLE_SPARKLING], null, 2)}\n`;
}

export function getWineImportPrompt(): string {
    const countryTable = COUNTRY_ORDER.map(
        (id) => `- "${id}" → region "${COUNTRY_LABELS[id]}" (ISO ${COUNTRY_ID_TO_ISO2[id]})`,
    ).join("\n");

    const regionBlocks = COUNTRY_ORDER.map((id) => {
        const regions = COUNTRY_DEFINITIONS[id].regions.join(", ");
        return `${COUNTRY_LABELS[id]} (country: "${id}"):\n${regions}`;
    }).join("\n\n");

    const countryIds = COUNTRY_ORDER.map((id) => `"${id}"`).join(" | ");

    return `ÚKOL
Z podkladů, které ti uživatel pošle (seznam vín, tabulka, e-mail, text, PDF přepis), vytvoř importní JSON pro katalog Soledivino.

VÝSTUP
- Vrať POUZE validní JSON — nic jiného. Žádný komentář, žádný úvod, žádné markdown plotýnky (\`\`\`).
- Kořen je pole objektů: [ { ... }, { ... } ]
- Kódování UTF-8. Soubor pojmenuj wines-import.json.
- Nepřidávej pole id, image, color — ty doplníme my automaticky.
- Stejný slug jako u existujícího vína = AKTUALIZACE (fotka a barva zůstanou). Nový slug = nové víno.
- Klíče piš přesně anglicky (name, country, regione, …). Hodnoty popisů piš česky.

POVINNÁ POLE u každého vína
- name (string) — přesný název vína
- country — přesně jedna hodnota z: ${countryIds}
- region — český název země na kartě / detailu; musí odpovídat country (viz tabulka níže), např. "Itálie", "Španělsko", "Česko"
- regione — přesný název správního regionu ze seznamu REGIONY níže (NE apelace typu Barolo / Chianti / Bordeaux / Rioja / Douro)
- type — "red" | "white" | "rose" | "sparkling" | "orange" (šumivá a macerovaná/oranžová vína mají vlastní typ; jemnější rozlišení patří do subType)
- alcohol — např. "13,5 %". Pokud v podkladech chybí, je placeholder ("xx%", "?") nebo není ověřený pro daný ročník, použij null. Na webu se pak zobrazí „upřesníme v nabídce“.
- volume — základní objem, např. "0,75 l". Pokud chybí, použij "0,75 l"
- vintage — ročník, např. "2021". U nonvintage vín (typicky šumivá) "NV". Pokud ročník v podkladech chybí, pole vynech — NIKDY ho nevymýšlej
- description — krátký úvod na detail vína, 1–3 věty česky

PROPOJENÍ S VINAŘSTVÍM (vyplň vždy)
- slug — URL víno, malými písmeny bez diakritiky, doporučeně "<winerySlug>-<název>", např. "giovanni-rosso-barolo-bussia". Musí být unikátní.
- winerySlug — slug vinařství ze souboru wineries-import.json (např. "giovanni-rosso"). Detail vinařství z něj automaticky vypíše všechna jeho vína.

KATALOGOVÁ POLE (vyplň, když to z podkladů jde; jinak pole vynech)
- grapes — pole odrůd, originální názvy: ["Nebbiolo"], ["Riesling"], ["Grüner Veltliner"]
- appellation — apelace, např. "Barolo DOCG", "Etna DOC", "Mosel"
- sweetness — "dry" | "off-dry" | "semi-sweet" | "sweet" (u německých ryzlinků vždy vyplň: trocken = dry, feinherb/halbtrocken = off-dry, Kabinett/Spätlese sladké = semi-sweet/sweet)
- subType — "pet-nat" | "metodo-classico" | "col-fondo" | "macerated" (jen pokud sedí)
- isFeatured — true u vín označených v podkladech jako „prodávat“ / doporučené; jinak pole vynech
- certifications — pole: "Demeter" | "Biodynamika" | "Bio" | "Naturální"
- awards — pole ocenění / bodů / průvodců, např. ["Tre Bicchieri"], ["Gambero Rosso 3 bicchieri"]
- bottleFormats — pole dostupných formátů, např. ["0,75 l", "Magnum 1,5 l"]. Pokud jen 0,75 l, vynech.
- editionNote — limitace, např. "Limitovaná edice 350 lahví"
- availability — "in_stock" | "on_request". on_request = striktně alokační položka, zobrazí štítek „Na vyžádání“. Typicky vína od Lorenzo Accomasso, Fonterenza, Flavio Roddolo, Richard Stávek a bílé od Vino di Anna — ale řiď se hlavně podklady.
- allergens — povinný údaj na detailu; výchozí "Obsahuje siřičitany" (pokud podklady neuvádí jinak, např. vaječný bílek / kasein při čiření)
- servingTemp — např. "16–18 °C"
- agingPotential — např. "10+ let"
- price — interní cena jako text (na webu se NEZOBRAZUJE; když ji podklady nemají, vynech)
- searchKeywords — pole českých i originálních synonym a variant bez diakritiky pro vyhledávání: česká jména odrůd (ryzlink → Riesling, veltlín → Grüner Veltliner, frankovka → Blaufränkisch), styl (oranžové, šumivé, petnat), formát (magnum), jméno vinaře, pokud se liší od názvu vinařství (Anna Martens → Vino di Anna, Wally Viberti → Santamaria)

PŘÍBĚH VÍNA (vyplň vždy, když to z podkladů jde; jinak pole úplně vynech)
- aroma — vůně
- tasteProfile — chuť / tělo
- finish — závěr
- terroir — místo, půda, klima (stručně)
- winemaker — kdo to dělá, kde, jak dlouho, čím je vinařství specifické
- winemakerPhilosophy — postoj k vinici a sklepu, 1–3 věty
- productionStyle — "traditional" | "modern"
- productionStyleNote — proč je víno tradiční / moderní, lidsky
- naturalCategory — "classic" | "low-intervention" | "natural" | "biodynamic" | "orange"
- pairing — jídlo
- emotionalTrace — nálada / situace, krátce

MAPOVÁNÍ ZEMÍ (country → region)
${countryTable}

PRAVIDLA PRO ZEMI A REGION
- country musí být přesný slug z tabulky výše (např. "italy", ne "Itálie").
- region je český popisek země z téže tabulky (např. "Itálie").
- regione musí být přesná shoda s jedním názvem ze seznamu REGIONY pro danou zemi.
- Pokud podklady uvádí jen apelaci (Barolo, Chianti Classico, Rioja, Douro…), mapuj ji na správní region (Piemonte, Toscana, La Rioja, …).
- Pokud zemi nelze bezpečně určit, záznam vynech — nevymýšlej.

JAZYK A TÓN
- Všechny popisy piš česky.
- Klidný, řemeslný tón. Bez klišé („symfonie chutí“, „nebeský zážitek“, „unikátní terroir“).
- Nevymýšlej ročník, alkohol, jméno vinaře ani fakta, která v podkladech nejsou.
- Jeden objekt = jedno víno. Stejný vinař u více vín se zopakuje v poli winemaker u každého vína.

REGIONY (pole regione — použij přesně tento řetězec)

${regionBlocks}

PŘÍKLADY (klasické tiché víno + šumivé pet-nat bez ověřeného alkoholu)
${JSON.stringify([WINE_IMPORT_EXAMPLE, WINE_IMPORT_EXAMPLE_SPARKLING], null, 2)}
`;
}
