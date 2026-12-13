import type { Availability, Sweetness, WineSubType } from "./content-types";

/** Lowercase, strip diacritics and non-alphanumerics. */
export function normalizeKey(value: string): string {
    return value
        .normalize("NFD")
        .replace(/[̀-ͯ]/g, "")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "");
}

export function asText(value: unknown): string {
    if (typeof value === "string") return value.trim();
    if (typeof value === "number" && Number.isFinite(value)) return String(value);
    return "";
}

export function optionalText(value: unknown): string | undefined {
    const text = asText(value);
    return text || undefined;
}

/** Accepts an array or a comma / newline separated string. Dedupes, keeps order. */
export function toStringList(value: unknown): string[] {
    const raw: unknown[] = Array.isArray(value)
        ? value
        : typeof value === "string"
          ? value.split(/[\n,;]/)
          : [];
    const seen = new Set<string>();
    const out: string[] = [];
    for (const item of raw) {
        const text = asText(item);
        if (!text) continue;
        const key = normalizeKey(text);
        if (seen.has(key)) continue;
        seen.add(key);
        out.push(text);
    }
    return out;
}

export function optionalList(value: unknown): string[] | undefined {
    const list = toStringList(value);
    return list.length > 0 ? list : undefined;
}

export function parseBool(value: unknown): boolean {
    if (typeof value === "boolean") return value;
    const key = normalizeKey(asText(value));
    return ["true", "1", "yes", "ano", "on", "prodavat"].includes(key);
}

const PLACEHOLDER_ALCOHOL = new Set(["xx", "xxx", "na", "null", "nevime", "neuvedeno", "?"]);

/** Returns null for missing / placeholder values such as "xx%". */
export function parseAlcohol(value: unknown): string | null {
    const text = asText(value);
    if (!text) return null;
    const key = normalizeKey(text);
    if (!key || PLACEHOLDER_ALCOHOL.has(key) || /^x+$/.test(key)) return null;
    return text;
}

export function resolveSweetness(value: unknown): Sweetness | undefined {
    const key = normalizeKey(asText(value));
    if (!key) return undefined;
    if (["dry", "suche", "secco", "trocken", "sec", "brut", "extrabrut", "brutnature", "pasdose"].includes(key)) {
        return "dry";
    }
    if (["offdry", "polosuche", "halbtrocken", "feinherb", "abboccato", "demisec", "extradry"].includes(key)) {
        return "off-dry";
    }
    if (["semisweet", "polosladke", "amabile", "lieblich", "moelleux"].includes(key)) {
        return "semi-sweet";
    }
    if (["sweet", "sladke", "dolce", "suss", "doux", "passito", "auslese", "beerenauslese"].includes(key)) {
        return "sweet";
    }
    return undefined;
}

export function resolveAvailability(value: unknown): Availability | undefined {
    const key = normalizeKey(asText(value));
    if (!key) return undefined;
    if (["instock", "skladem", "available", "dostupne"].includes(key)) return "in_stock";
    if (["onrequest", "navyzadani", "allocation", "alokace", "request"].includes(key)) {
        return "on_request";
    }
    return undefined;
}

export function resolveSubType(value: unknown): WineSubType | undefined {
    const text = asText(value);
    const key = normalizeKey(text);
    if (!key) return undefined;
    if (["petnat", "petillantnaturel", "ancestrale", "metodoancestrale"].includes(key)) return "pet-nat";
    if (["metodoclassico", "classicmethod", "methodetraditionnelle", "champenoise", "traditionalmethod"].includes(key)) {
        return "metodo-classico";
    }
    if (["colfondo", "surlie"].includes(key)) return "col-fondo";
    if (["macerated", "macerovane", "skincontact", "orange", "amber", "oranzove"].includes(key)) {
        return "macerated";
    }
    return text.toLowerCase();
}

const CERTIFICATION_CANON: Record<string, string> = {
    demeter: "Demeter",
    biodynamika: "Biodynamika",
    biodynamic: "Biodynamika",
    biodynamicke: "Biodynamika",
    biodinamico: "Biodynamika",
    bio: "Bio",
    organic: "Bio",
    biologico: "Bio",
    ekologicke: "Bio",
    eko: "Bio",
    naturalni: "Naturální",
    natural: "Naturální",
    naturale: "Naturální",
    vinnatur: "VinNatur",
    triplea: "Triple A",
};

export function normalizeCertifications(value: unknown): string[] | undefined {
    const list = toStringList(value).map((item) => CERTIFICATION_CANON[normalizeKey(item)] ?? item);
    return optionalList(list);
}
