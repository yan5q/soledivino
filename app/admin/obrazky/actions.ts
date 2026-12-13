"use server";

import { saveSiteImages } from "@/app/lib/content-actions";
import { defaultSiteImages } from "@/app/lib/content-migrate";
import type { SiteImages } from "@/app/lib/content-types";

export type SiteImagesFormState = {
    error?: string;
    success?: string;
};

export async function saveSiteImagesAction(
    _prevState: SiteImagesFormState,
    formData: FormData,
): Promise<SiteImagesFormState> {
    const defaults = defaultSiteImages();
    const images = { ...defaults };
    for (const key of Object.keys(defaults) as (keyof SiteImages)[]) {
        const value = String(formData.get(key) ?? "").trim();
        // Empty slot = bundled default image.
        images[key] = value || defaults[key];
    }

    try {
        await saveSiteImages(images);
        return { success: "Obrázky byly uloženy." };
    } catch {
        return { error: "Uložení se nezdařilo. Zkontrolujte konfiguraci Redis." };
    }
}
