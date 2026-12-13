"use server";

import { saveLegalPages } from "@/app/lib/content-actions";
import type { LegalPages } from "@/app/lib/content-types";

export type LegalPagesFormState = {
    error?: string;
    success?: string;
};

export async function saveLegalPagesAction(
    _prevState: LegalPagesFormState,
    formData: FormData,
): Promise<LegalPagesFormState> {
    const today = new Date().toISOString().slice(0, 10);
    const page = (prefix: "gdpr" | "terms") => ({
        title: String(formData.get(`${prefix}Title`) ?? "").trim(),
        body: String(formData.get(`${prefix}Body`) ?? "").replace(/\r\n/g, "\n").trim(),
        updatedAt: String(formData.get(`${prefix}UpdatedAt`) ?? "").trim() || today,
    });

    const pages: LegalPages = { gdpr: page("gdpr"), terms: page("terms") };

    if (!pages.gdpr.title || !pages.gdpr.body || !pages.terms.title || !pages.terms.body) {
        return { error: "Vyplňte nadpis i text obou stránek." };
    }

    try {
        await saveLegalPages(pages);
        return { success: "Právní stránky byly uloženy." };
    } catch {
        return { error: "Uložení se nezdařilo. Zkontrolujte konfiguraci Redis." };
    }
}
