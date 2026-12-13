"use server";

import { redirect } from "next/navigation";
import { saveProducts } from "@/app/lib/content-actions";
import type {
    CountryId,
    NaturalCategory,
    Product,
    ProductionStyle,
    WineType,
} from "@/app/lib/content-types";
import { newId } from "@/app/lib/content-migrate";
import { getProductsRaw, getSiteImagesRaw } from "@/app/lib/content";
import { COUNTRY_DEFINITIONS, isCountryId } from "@/app/lib/regions";
import { normalizeProduct } from "@/app/lib/product-country";
import { parseWineImportPayload } from "@/app/lib/wine-import";
import { toWineSlug, uniqueSlug } from "@/app/lib/wine-slug";
import {
    normalizeCertifications,
    optionalList,
    parseAlcohol,
    resolveAvailability,
    resolveSubType,
    resolveSweetness,
} from "@/app/lib/catalog-fields";
import { DEFAULT_ALLERGENS } from "@/app/lib/content-types";

export type WineFormState = {
    error?: string;
    success?: string;
};

const PRODUCTION_STYLES = new Set<ProductionStyle>(["traditional", "modern"]);
const NATURAL_CATEGORIES = new Set<NaturalCategory>([
    "classic",
    "low-intervention",
    "natural",
    "biodynamic",
    "orange",
]);

function optionalText(formData: FormData, key: string): string | undefined {
    const value = String(formData.get(key) ?? "").trim();
    return value || undefined;
}

function optionalEnum<T extends string>(
    formData: FormData,
    key: string,
    allowed: Set<T>,
): T | undefined {
    const value = String(formData.get(key) ?? "").trim();
    if (!value) return undefined;
    return allowed.has(value as T) ? (value as T) : undefined;
}

function parseWineForm(
    formData: FormData,
    products: Product[],
    existing?: Product,
): Product | null {
    const name = String(formData.get("name") ?? "").trim();
    const countryRaw = String(formData.get("country") ?? "").trim();
    const country: CountryId = isCountryId(countryRaw) ? countryRaw : "italy";
    const region = String(formData.get("region") ?? "").trim();
    const regione = String(formData.get("regione") ?? "").trim();
    const type = String(formData.get("type") ?? "") as WineType;
    const color = String(formData.get("color") ?? "").trim();
    const alcohol = String(formData.get("alcohol") ?? "").trim();
    const volume = String(formData.get("volume") ?? "").trim();
    const vintage = String(formData.get("vintage") ?? "").trim();
    const description = String(formData.get("description") ?? "").trim();
    const image = String(formData.get("image") ?? "").trim();

    const allowedRegions = new Set(COUNTRY_DEFINITIONS[country].regions);
    if (
        !name ||
        !region ||
        !regione ||
        !allowedRegions.has(regione) ||
        !type ||
        !color ||
        !image ||
        !description
    ) {
        return null;
    }

    const winerySlug = optionalText(formData, "winerySlug");
    const requestedSlug = toWineSlug(optionalText(formData, "slug") ?? name);
    const taken = new Set(
        products.filter((product) => product.id !== existing?.id).map((product) => product.slug),
    );
    const slug = uniqueSlug(requestedSlug || toWineSlug(name), taken, winerySlug);

    return normalizeProduct({
        id: existing?.id ?? newId(),
        slug,
        name,
        country,
        region,
        regione,
        type,
        color,
        image,
        description,
        alcohol: parseAlcohol(alcohol),
        volume: volume || "0.75l",
        vintage: vintage || "2020",
        aroma: optionalText(formData, "aroma"),
        tasteProfile: optionalText(formData, "tasteProfile"),
        finish: optionalText(formData, "finish"),
        terroir: optionalText(formData, "terroir"),
        winemaker: optionalText(formData, "winemaker"),
        productionStyle: optionalEnum(formData, "productionStyle", PRODUCTION_STYLES),
        productionStyleNote: optionalText(formData, "productionStyleNote"),
        naturalCategory: optionalEnum(formData, "naturalCategory", NATURAL_CATEGORIES),
        winemakerPhilosophy: optionalText(formData, "winemakerPhilosophy"),
        emotionalTrace: optionalText(formData, "emotionalTrace"),
        pairing: optionalText(formData, "pairing"),
        winerySlug,
        grapes: optionalList(formData.get("grapes")),
        appellation: optionalText(formData, "appellation"),
        sweetness: resolveSweetness(formData.get("sweetness")),
        subType: resolveSubType(formData.get("subType")),
        isFeatured: formData.get("isFeatured") === "on",
        allergens: optionalText(formData, "allergens") ?? DEFAULT_ALLERGENS,
        servingTemp: optionalText(formData, "servingTemp"),
        agingPotential: optionalText(formData, "agingPotential"),
        certifications: normalizeCertifications(formData.get("certifications")),
        awards: optionalList(formData.get("awards")),
        bottleFormats: optionalList(formData.get("bottleFormats")),
        editionNote: optionalText(formData, "editionNote"),
        availability: resolveAvailability(formData.get("availability")),
        price: optionalText(formData, "price"),
        searchKeywords: optionalList(formData.get("searchKeywords")),
    });
}

export async function createWineAction(
    _prevState: WineFormState,
    formData: FormData,
): Promise<WineFormState> {
    const products = await getProductsRaw();
    const wine = parseWineForm(formData, products);
    if (!wine) {
        return { error: "Vyplňte všechna povinná pole." };
    }

    await saveProducts([...products, wine]);
    redirect(`/admin/vina/${wine.id}?saved=1`);
}

export async function updateWineAction(
    id: string,
    _prevState: WineFormState,
    formData: FormData,
): Promise<WineFormState> {
    const products = await getProductsRaw();
    const existing = products.find((product) => product.id === id);

    if (!existing) {
        return { error: "Víno nebylo nalezeno." };
    }

    const wine = parseWineForm(formData, products, existing);
    if (!wine) {
        return { error: "Vyplňte všechna povinná pole." };
    }

    const updated = products.map((product) => (product.id === id ? wine : product));
    await saveProducts(updated);
    return { success: "Změny byly uloženy." };
}

export async function deleteWineAction(id: string) {
    const products = await getProductsRaw();
    const updated = products.filter((product) => product.id !== id);
    await saveProducts(updated);
    redirect("/admin/vina");
}

export type WineImportState = {
    error?: string;
    success?: string;
    imported?: number;
    skipped?: { index: number; name?: string; message: string }[];
    failed?: { index: number; name?: string; message: string }[];
};

export async function importWinesAction(
    _prevState: WineImportState,
    formData: FormData,
): Promise<WineImportState> {
    const raw = String(formData.get("json") ?? "");
    const [products, images] = await Promise.all([getProductsRaw(), getSiteImagesRaw()]);
    const parsed = parseWineImportPayload(raw, products, images.winePlaceholder);

    if (!parsed.ok) {
        return { error: parsed.error };
    }

    if (parsed.wines.length === 0 && parsed.updated.length === 0) {
        return {
            error: "Nepodařilo se importovat žádné víno.",
            skipped: parsed.skipped,
            failed: parsed.failed,
        };
    }

    const updatesById = new Map(parsed.updated.map((wine) => [wine.id, wine]));
    const merged = products.map((product) => updatesById.get(product.id) ?? product);
    await saveProducts([...merged, ...parsed.wines]);

    const created = parsed.wines.length;
    const changed = parsed.updated.length;
    const count = created + changed;
    const createdLabel =
        created === 1 ? "1 nové víno" : created >= 2 && created <= 4 ? `${created} nová vína` : `${created} nových vín`;
    const countLabel = changed ? `${createdLabel}, aktualizováno ${changed}` : createdLabel;
    const skippedCount = parsed.skipped.length;
    const failedCount = parsed.failed.length;
    const extra =
        skippedCount || failedCount
            ? ` Přeskočeno ${skippedCount}, s chybami ${failedCount}.`
            : "";

    return {
        success: `Importováno ${countLabel}.${extra}`,
        imported: count,
        skipped: parsed.skipped,
        failed: parsed.failed,
    };
}
