"use server";

import { redirect } from "next/navigation";
import { saveProducts, saveWineries } from "@/app/lib/content-actions";
import { getProductsRaw, getSiteImagesRaw, getWineriesRaw } from "@/app/lib/content";
import type { Winery } from "@/app/lib/content-types";
import { newId } from "@/app/lib/content-migrate";
import { normalizeCertifications, optionalList, resolveAvailability } from "@/app/lib/catalog-fields";
import { COUNTRY_DEFINITIONS, COUNTRY_LABELS, isCountryId } from "@/app/lib/regions";
import { toWineSlug } from "@/app/lib/wine-slug";
import { parseWineryImportPayload } from "@/app/lib/winery-import";

export type WineryFormState = {
    error?: string;
    success?: string;
};

function parseGallery(formData: FormData): string[] | undefined {
    try {
        const parsed = JSON.parse(String(formData.get("galleryImages") ?? "[]")) as unknown;
        if (!Array.isArray(parsed)) return undefined;
        const urls = parsed.filter((item): item is string => typeof item === "string" && Boolean(item.trim()));
        return urls.length > 0 ? urls : undefined;
    } catch {
        return undefined;
    }
}

function text(formData: FormData, key: string): string | undefined {
    const value = String(formData.get(key) ?? "").trim();
    return value || undefined;
}

async function parseWineryForm(formData: FormData, existing?: Winery): Promise<Winery | { error: string }> {
    const name = String(formData.get("name") ?? "").trim();
    const countryRaw = String(formData.get("countrySlug") ?? "").trim();
    const description = String(formData.get("description") ?? "").trim();
    const tileImage = String(formData.get("tileImage") ?? "").trim();
    const heroImage = String(formData.get("heroImage") ?? "").trim();
    const logo = String(formData.get("logo") ?? "").trim();

    if (!name || !isCountryId(countryRaw) || !description || !tileImage || !heroImage) {
        return { error: "Vyplňte všechna povinná pole." };
    }

    const slug = toWineSlug(text(formData, "slug") ?? existing?.slug ?? name);
    if (!slug) {
        return { error: "Z názvu nelze vytvořit adresu stránky." };
    }

    const regione = text(formData, "regione");
    const website = text(formData, "website");
    if (website && !/^https?:\/\//i.test(website)) {
        return { error: "Web musí začínat https:// nebo http://." };
    }

    return {
        id: existing?.id ?? newId(),
        slug,
        name,
        country: COUNTRY_LABELS[countryRaw],
        countrySlug: countryRaw,
        regione: regione && COUNTRY_DEFINITIONS[countryRaw].regions.includes(regione) ? regione : undefined,
        subregion: text(formData, "subregion"),
        description,
        logo: logo || undefined,
        tileImage,
        heroImage,
        galleryImages: parseGallery(formData),
        winemaker: text(formData, "winemaker"),
        philosophy: text(formData, "philosophy"),
        website,
        certifications: normalizeCertifications(formData.get("certifications")),
        awards: optionalList(formData.get("awards")),
        availability: resolveAvailability(formData.get("availability")),
        searchKeywords: optionalList(formData.get("searchKeywords")),
        wineSlugs: existing?.wineSlugs ?? [],
    };
}

export async function createWineryAction(
    _prevState: WineryFormState,
    formData: FormData,
): Promise<WineryFormState> {
    const parsed = await parseWineryForm(formData);
    if ("error" in parsed) {
        return { error: parsed.error };
    }

    const wineries = await getWineriesRaw();
    if (wineries.some((winery) => winery.slug === parsed.slug)) {
        return { error: "Vinařství s tímto názvem už existuje." };
    }

    await saveWineries([...wineries, parsed]);
    redirect(`/admin/vinarstvi/${parsed.id}?saved=1`);
}

export async function updateWineryAction(
    id: string,
    _prevState: WineryFormState,
    formData: FormData,
): Promise<WineryFormState> {
    const wineries = await getWineriesRaw();
    const existing = wineries.find((winery) => winery.id === id);

    if (!existing) {
        return { error: "Vinařství nebylo nalezeno." };
    }

    const parsed = await parseWineryForm(formData, existing);
    if ("error" in parsed) {
        return { error: parsed.error };
    }

    if (wineries.some((winery) => winery.slug === parsed.slug && winery.id !== id)) {
        return { error: "Vinařství s tímto názvem už existuje." };
    }

    const updated = wineries.map((winery) => (winery.id === id ? parsed : winery));
    await saveWineries(updated);

    if (parsed.slug !== existing.slug) {
        const products = await getProductsRaw();
        if (products.some((wine) => wine.winerySlug === existing.slug)) {
            await saveProducts(
                products.map((wine) =>
                    wine.winerySlug === existing.slug ? { ...wine, winerySlug: parsed.slug } : wine,
                ),
            );
        }
    }

    return { success: "Změny byly uloženy." };
}

export async function deleteWineryAction(id: string) {
    const wineries = await getWineriesRaw();
    const updated = wineries.filter((winery) => winery.id !== id);
    await saveWineries(updated);
    redirect("/admin/vinarstvi");
}

export type WineryImportState = {
    error?: string;
    success?: string;
    imported?: number;
    skipped?: { index: number; name?: string; message: string }[];
    failed?: { index: number; name?: string; message: string }[];
};

export async function importWineriesAction(
    _prevState: WineryImportState,
    formData: FormData,
): Promise<WineryImportState> {
    const raw = String(formData.get("json") ?? "");
    const [wineries, products, images] = await Promise.all([
        getWineriesRaw(),
        getProductsRaw(),
        getSiteImagesRaw(),
    ]);
    const parsed = parseWineryImportPayload(raw, wineries, products, {
        tile: images.wineryTilePlaceholder,
        hero: images.wineryHeroPlaceholder,
    });

    if (!parsed.ok) {
        return { error: parsed.error };
    }

    const changed = JSON.stringify(parsed.wineries) !== JSON.stringify(wineries);
    if (!changed) {
        return {
            error: parsed.failed.length
                ? "Nepodařilo se importovat žádné vinařství."
                : "V souboru nebyla žádná nová ani změněná vinařství.",
            skipped: parsed.skipped,
            failed: parsed.failed,
        };
    }

    await saveWineries(parsed.wineries);

    const existingSlugs = new Set(wineries.map((winery) => winery.slug));
    const imported = parsed.wineries.filter((winery) => {
        const previous = wineries.find((item) => item.slug === winery.slug);
        return !previous || JSON.stringify(previous) !== JSON.stringify(winery);
    }).length;

    const created = parsed.wineries.filter((winery) => !existingSlugs.has(winery.slug)).length;
    const updated = imported - created;
    const parts: string[] = [];
    if (created) {
        parts.push(created === 1 ? "1 nové" : `${created} nových`);
    }
    if (updated) {
        parts.push(updated === 1 ? "1 aktualizované" : `${updated} aktualizovaných`);
    }

    const skippedCount = parsed.skipped.length;
    const failedCount = parsed.failed.length;
    const extra =
        skippedCount || failedCount
            ? ` Přeskočeno ${skippedCount}, s chybami ${failedCount}.`
            : "";

    return {
        success: `Importováno: ${parts.join(", ") || "uloženo"}.${extra}`,
        imported,
        skipped: parsed.skipped,
        failed: parsed.failed,
    };
}
