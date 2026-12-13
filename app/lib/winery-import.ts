import type { Product, Winery } from "./content-types";
import { newId } from "./content-migrate";
import {
    normalizeCertifications,
    optionalList,
    resolveAvailability,
    toStringList,
} from "./catalog-fields";
import { COUNTRY_DEFINITIONS, COUNTRY_LABELS, COUNTRY_ORDER } from "./regions";
import { inferCountryFromRegion, resolveCountry, resolveRegion } from "./wine-import";
import { findWineBySlug, toWineSlug } from "./wine-slug";

export const WINERY_IMPORT_MAX_ITEMS = 100;
export const WINERY_IMPORT_MAX_CHARS = 200_000;
export const WINERY_IMPORT_PLACEHOLDER_TILE = "/hero.png";
export const WINERY_IMPORT_PLACEHOLDER_HERO = "/main-objevte.jpg";

export type WineryImportIssue = {
    index: number;
    name?: string;
    message: string;
};

export type ParseWineryImportResult =
    | { ok: false; error: string }
    | {
          ok: true;
          wineries: Winery[];
          skipped: WineryImportIssue[];
          failed: WineryImportIssue[];
      };

function asText(value: unknown): string {
    if (typeof value === "string") return value.trim();
    if (typeof value === "number" && Number.isFinite(value)) return String(value);
    return "";
}

function optionalText(value: unknown): string | undefined {
    const text = asText(value);
    return text || undefined;
}

function isRecord(value: unknown): value is Record<string, unknown> {
    return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function parseWineSlugs(
    value: unknown,
    products: Product[],
    index: number,
    name: string,
    skipped: WineryImportIssue[],
): string[] {
    if (value === undefined || value === null) {
        return [];
    }

    const raw = Array.isArray(value) ? value : [value];
    const slugs: string[] = [];
    const seen = new Set<string>();

    for (const item of raw) {
        const slug = asText(item);
        if (!slug) continue;

        const wine = findWineBySlug(products, slug);
        if (!wine) {
            skipped.push({
                index,
                name,
                message: `Neznámé víno „${slug}“ — přeskočeno.`,
            });
            continue;
        }

        if (seen.has(wine.slug)) continue;
        seen.add(wine.slug);
        slugs.push(wine.slug);
    }

    return slugs;
}

export function parseWineryImportPayload(
    raw: string,
    existing: Winery[],
    products: Product[],
    placeholders: { tile: string; hero: string } = {
        tile: WINERY_IMPORT_PLACEHOLDER_TILE,
        hero: WINERY_IMPORT_PLACEHOLDER_HERO,
    },
): ParseWineryImportResult {
    const trimmed = raw.trim();
    if (!trimmed) {
        return { ok: false, error: "Vložte JSON nebo nahrajte soubor." };
    }

    if (trimmed.length > WINERY_IMPORT_MAX_CHARS) {
        return { ok: false, error: "JSON je příliš velký." };
    }

    let parsed: unknown;
    try {
        parsed = JSON.parse(trimmed);
    } catch {
        return { ok: false, error: "JSON se nepodařilo přečíst. Zkontrolujte syntaxi." };
    }

    const records = Array.isArray(parsed) ? parsed : [parsed];
    if (records.length > WINERY_IMPORT_MAX_ITEMS) {
        return { ok: false, error: `Najednou lze importovat nejvýše ${WINERY_IMPORT_MAX_ITEMS} vinařství.` };
    }

    const bySlug = new Map(existing.map((winery) => [winery.slug, winery]));
    const wineries: Winery[] = [...existing];
    const skipped: WineryImportIssue[] = [];
    const failed: WineryImportIssue[] = [];
    const seenInPayload = new Set<string>();

    records.forEach((record, index) => {
        if (!isRecord(record)) {
            failed.push({ index, message: "Záznam musí být objekt." });
            return;
        }

        const name = asText(record.name);
        if (!name) {
            failed.push({ index, message: "Chybí název." });
            return;
        }

        const slug = optionalText(record.slug) ?? toWineSlug(name);
        if (!slug) {
            failed.push({ index, name, message: "Nelze vytvořit slug." });
            return;
        }

        if (seenInPayload.has(slug)) {
            failed.push({ index, name, message: `Slug „${slug}“ je v souboru vícekrát.` });
            return;
        }
        seenInPayload.add(slug);

        const description = asText(record.description);
        const countrySlug =
            resolveCountry(record.countrySlug) ??
            resolveCountry(record.country) ??
            inferCountryFromRegion(record.regione);
        if (!countrySlug || !description) {
            failed.push({
                index,
                name,
                message: countrySlug ? "Vyplňte popis." : "Neznámá nebo chybějící země (country).",
            });
            return;
        }

        let regione: string | undefined;
        if (asText(record.regione)) {
            regione = resolveRegion(countrySlug, record.regione) ?? undefined;
            if (!regione) {
                skipped.push({
                    index,
                    name,
                    message: `Neznámý region „${asText(record.regione)}“ pro ${COUNTRY_LABELS[countrySlug]} — region nevyplněn.`,
                });
            }
        }

        const wineSlugs = parseWineSlugs(record.wineSlugs, products, index, name, skipped);
        const existingWinery = bySlug.get(slug);
        const galleryImages = toStringList(record.galleryImages);
        const winery: Winery = {
            id: existingWinery?.id ?? newId(),
            slug,
            name,
            country: COUNTRY_LABELS[countrySlug],
            countrySlug,
            regione: regione ?? existingWinery?.regione,
            subregion: optionalText(record.subregion),
            winemaker: optionalText(record.winemaker),
            philosophy: optionalText(record.philosophy),
            website: optionalText(record.website),
            galleryImages: galleryImages.length > 0 ? galleryImages : existingWinery?.galleryImages,
            certifications: normalizeCertifications(record.certifications),
            awards: optionalList(record.awards),
            availability: resolveAvailability(record.availability),
            searchKeywords: optionalList(record.searchKeywords),
            description,
            logo: optionalText(record.logo) ?? existingWinery?.logo,
            tileImage:
                optionalText(record.tileImage) ??
                existingWinery?.tileImage ??
                placeholders.tile,
            heroImage:
                optionalText(record.heroImage) ??
                existingWinery?.heroImage ??
                placeholders.hero,
            wineSlugs: wineSlugs.length > 0 ? wineSlugs : (existingWinery?.wineSlugs ?? []),
        };

        if (existingWinery) {
            const position = wineries.findIndex((item) => item.id === existingWinery.id);
            wineries[position] = winery;
            bySlug.set(slug, winery);
            return;
        }

        wineries.push(winery);
        bySlug.set(slug, winery);
    });

    return { ok: true, wineries, skipped, failed };
}

export const WINERY_IMPORT_EXAMPLE = {
    name: "Giovanni Rosso",
    slug: "giovanni-rosso",
    country: "Itálie",
    countrySlug: "italy",
    regione: "Piemonte",
    subregion: "Barolo",
    winemaker: "Davide Rosso",
    philosophy: "Víno se dělá ve vinici, sklep jen nepřekáží.",
    website: "https://www.giovannirosso.com",
    certifications: ["Bio"],
    awards: ["Tre Bicchieri"],
    availability: "in_stock",
    description:
        "Rodinné vinařství v Serralunga d'Alba, které pracuje s historickými crus Barola.",
    tileImage: "/hero.png",
    heroImage: "/main-objevte.jpg",
    galleryImages: [],
    searchKeywords: ["davide rosso", "serralunga", "barolo"],
};

export function getWineryImportExampleJson(): string {
    return `${JSON.stringify([WINERY_IMPORT_EXAMPLE], null, 2)}\n`;
}

export function getWineryImportPrompt(): string {
    const countries = COUNTRY_ORDER.map((id) => `"${id}" (${COUNTRY_LABELS[id]})`).join(", ");
    const regionBlocks = COUNTRY_ORDER.map(
        (id) => `${COUNTRY_LABELS[id]} (countrySlug "${id}"):\n${COUNTRY_DEFINITIONS[id].regions.join(", ")}`,
    ).join("\n\n");

    return `ÚKOL
Z podkladů o vinařstvích vytvoř importní JSON pro katalog Soledivino.

VÝSTUP
- Vrať POUZE validní JSON — nic jiného. Žádný komentář, žádný úvod, žádné markdown plotýnky (\`\`\`).
- Kořen je pole objektů: [ { ... }, { ... } ]
- Kódování UTF-8. Soubor pojmenuj wineries-import.json.
- Nepřidávej pole id — to doplníme my. Stejný slug jako existující vinařství = aktualizace.

POVINNÁ POLE u každého vinařství
- name (string) — název vinařství
- slug — URL část, malými písmeny bez diakritiky, např. "giovanni-rosso". Na tento slug odkazují vína polem winerySlug — musí sedět.
- country — český název země, např. "Itálie" (stejné jako pole region u vín)
- countrySlug — id země shodné s polem country u vín, jedno z: ${countries}
- description — 2–4 věty česky o vinařství

PROPOJENÍ S MAPOU
- regione — správní region přesně dle seznamu REGIONY níže (napojení na mapu). Apelaci (Barolo, Chianti, Etna…) nepiš sem, ale do subregion. České názvy (Piemont, Toskánsko, Sicílie) převeď na tvar ze seznamu (Piemonte, Toscana, Sicilia).
- subregion — podoblast / apelace, např. "Barolo", "Montalcino", "Etna", "Mosel"

VOLITELNÁ POLE (vyplň, pokud to z podkladů víš; jinak pole úplně vynech)
- winemaker — jméno vinaře, pokud se liší od názvu usedlosti (např. "Anna Martens" u "Vino di Anna")
- philosophy — jednověté motto vinařství
- website — oficiální web, celé URL s https:// (jen ověřené, nevymýšlej; když nevíš, vynech)
- certifications — pole: "Demeter" | "Biodynamika" | "Bio" | "Naturální"
- awards — pole ocenění / zmínek v průvodcích
- availability — "in_stock" | "on_request" (striktně alokační vinařství = "on_request", typicky Lorenzo Accomasso, Fonterenza, Flavio Roddolo, Richard Stávek — řiď se ale podklady)
- logo — URL loga (jinak se na mřížce zobrazí název)
- tileImage — fotka na mřížce
- heroImage — velká fotka na detailu
- galleryImages — pole URL fotek z vinic a sklepa
- searchKeywords — pole synonym pro vyhledávání: jméno vinaře (Anna Martens → Vino di Anna, Wally Viberti → Santamaria), varianty bez diakritiky, české názvy regionů (piemont, toskansko)

Vína se k vinařství přiřazují automaticky přes pole winerySlug u vín (wines-import.json). Pole wineSlugs už není potřeba.

JAZYK A TÓN
- Popisy piš česky, klidně a věcně. Bez klišé („symfonie chutí“, „unikátní terroir“). Nevymýšlej fakta, která v podkladech nejsou.
- Klíče piš přesně anglicky. Neuváděj ceny — vinařství je nemají.

REGIONY (pole regione — použij přesně tento řetězec)

${regionBlocks}

PŘÍKLAD JEDNOHO ZÁZNAMU
${JSON.stringify(WINERY_IMPORT_EXAMPLE, null, 2)}
`;
}
