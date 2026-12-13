import {
    NATURAL_CATEGORY_LABELS,
    SWEETNESS_LABELS,
    WINE_TYPE_SHORT_LABELS,
    subTypeLabel,
    type Product,
    type Winery,
} from "./content-types";

/** Lowercase + strip diacritics, collapse non-alphanumerics to spaces. */
export function foldText(value: string): string {
    return value
        .normalize("NFD")
        .replace(/[̀-ͯ]/g, "")
        .toLowerCase()
        .replace(/ß/g, "ss")
        .replace(/[^a-z0-9]+/g, " ")
        .trim();
}

/**
 * Built-in Czech ↔ original synonyms. Each group is folded; a query token matching
 * any member also matches documents containing any other member.
 * Per-item `searchKeywords` cover the rest (winemaker names etc.).
 */
const SYNONYM_GROUPS: string[][] = [
    ["ryzlink", "riesling", "rizling"],
    ["ryzlink vlassky", "welschriesling", "riesling italico", "grasevina", "olaszrizling"],
    ["veltlin", "veltlinske", "gruner veltliner", "gruner", "veltliner"],
    ["frankovka", "blaufrankisch", "lemberger", "kekfrankos"],
    ["rulandske", "pinot", "burgunder"],
    ["rulandske modre", "pinot noir", "pinot nero", "spatburgunder"],
    ["rulandske sede", "pinot gris", "pinot grigio", "grauburgunder"],
    ["rulandske bile", "pinot blanc", "pinot bianco", "weissburgunder"],
    ["tramin", "traminer", "gewurztraminer"],
    ["muskat", "moscato", "muscat", "muskateller"],
    ["sylvanske", "silvaner", "sylvaner"],
    ["oranzove", "oranzova", "orange", "macerovane", "macerace", "macerated", "skin contact", "amber"],
    ["sumive", "sumiva", "perlive", "sparkling", "spumante", "frizzante", "sekt", "pet nat", "petnat", "metodo classico"],
    ["cervene", "cervena", "rosso", "red", "rouge"],
    ["bile", "bila", "bianco", "white", "blanc"],
    ["ruzove", "ruzova", "rosato", "rose"],
    ["magnum", "1 5 l", "1 5l"],
    ["naturalni", "natural", "naturale", "naturalky", "natural wine"],
    ["biodynamicke", "biodynamika", "biodinamico", "demeter"],
    ["bio", "organic", "biologico", "eko"],
    ["suche", "dry", "trocken", "secco"],
    ["sladke", "sweet", "dolce", "passito"],
    ["piemont", "piemonte", "piedmont"],
    ["toskansko", "toscana", "tuscany"],
    ["sicilie", "sicilia", "sicily"],
    ["benatsko", "veneto"],
    ["kampanie", "campania"],
    ["apulie", "puglia"],
    ["sardinie", "sardegna"],
    ["italie", "italy", "italia"],
    ["nemecko", "germany", "deutschland"],
    ["rakousko", "austria", "osterreich"],
    ["francie", "france"],
    ["morava", "moravia", "mahren"],
];

const SYNONYM_INDEX = new Map<string, string[]>();
for (const group of SYNONYM_GROUPS) {
    const folded = group.map(foldText);
    for (const term of folded) {
        SYNONYM_INDEX.set(term, [...new Set([...(SYNONYM_INDEX.get(term) ?? []), ...folded])]);
    }
}

function expandToken(token: string): string[] {
    const exact = SYNONYM_INDEX.get(token);
    if (exact) return exact;
    // Prefix match on synonym terms ("ryzl" → ryzlink group) once the token is meaningful.
    if (token.length >= 4) {
        for (const [term, group] of SYNONYM_INDEX) {
            if (term.startsWith(token)) return [token, ...group];
        }
    }
    return [token];
}

/** Build a folded haystack from arbitrary parts. */
export function buildHaystack(parts: Array<string | string[] | undefined | null | false>): string {
    const flat: string[] = [];
    for (const part of parts) {
        if (!part) continue;
        if (Array.isArray(part)) flat.push(...part);
        else flat.push(part);
    }
    return ` ${foldText(flat.join(" | "))} `;
}

/** All query tokens must match (each via itself or a synonym). Empty query matches all. */
export function matchesQuery(haystack: string, query: string): boolean {
    const folded = foldText(query);
    if (!folded) return true;
    const tokens = folded.split(" ");
    return tokens.every((token) => expandToken(token).some((term) => haystack.includes(term)));
}

export function wineHaystack(wine: Product, wineryName?: string, winery?: Winery): string {
    return buildHaystack([
        wine.name,
        wineryName,
        winery?.winemaker,
        winery?.subregion,
        winery?.searchKeywords,
        wine.region,
        wine.regione,
        wine.appellation,
        wine.grapes,
        wine.vintage,
        WINE_TYPE_SHORT_LABELS[wine.type],
        wine.subType ? subTypeLabel(wine.subType) : undefined,
        wine.sweetness ? SWEETNESS_LABELS[wine.sweetness] : undefined,
        wine.naturalCategory ? NATURAL_CATEGORY_LABELS[wine.naturalCategory] : undefined,
        wine.certifications,
        wine.awards,
        wine.bottleFormats,
        wine.searchKeywords,
    ]);
}

export function wineryHaystack(winery: Winery, wines: Product[] = []): string {
    return buildHaystack([
        winery.name,
        winery.winemaker,
        winery.country,
        winery.regione,
        winery.subregion,
        winery.certifications,
        winery.awards,
        winery.searchKeywords,
        wines.flatMap((wine) => [wine.name, ...(wine.grapes ?? [])]),
    ]);
}
