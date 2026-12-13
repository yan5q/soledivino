"use server";

import { saveSiteSettings } from "@/app/lib/content-actions";
import type { AnalyticsProvider, SiteSettings } from "@/app/lib/content-types";

export type SiteSettingsFormState = {
    error?: string;
    success?: string;
};

const PROVIDERS = new Set<AnalyticsProvider>(["none", "plausible", "umami", "ga4"]);

function text(formData: FormData, key: string): string {
    return String(formData.get(key) ?? "").trim();
}

export async function saveSiteSettingsAction(
    _prevState: SiteSettingsFormState,
    formData: FormData,
): Promise<SiteSettingsFormState> {
    const providerRaw = text(formData, "provider") as AnalyticsProvider;
    const provider = PROVIDERS.has(providerRaw) ? providerRaw : "none";

    const settings: SiteSettings = {
        ageGateEnabled: formData.get("ageGateEnabled") === "on",
        analytics: {
            provider,
            plausibleDomain: text(formData, "plausibleDomain"),
            plausibleScriptSrc: text(formData, "plausibleScriptSrc") || "https://plausible.io/js/script.js",
            umamiWebsiteId: text(formData, "umamiWebsiteId"),
            umamiScriptSrc: text(formData, "umamiScriptSrc") || "https://cloud.umami.is/script.js",
            ga4MeasurementId: text(formData, "ga4MeasurementId"),
        },
    };

    const { analytics } = settings;
    if (provider === "plausible" && !analytics.plausibleDomain) {
        return { error: "Pro Plausible vyplňte doménu webu." };
    }
    if (provider === "umami" && !analytics.umamiWebsiteId) {
        return { error: "Pro Umami vyplňte Website ID." };
    }
    if (provider === "ga4" && !/^G-[A-Z0-9]+$/i.test(analytics.ga4MeasurementId)) {
        return { error: "Pro GA4 vyplňte Measurement ID ve tvaru G-XXXXXXX." };
    }
    for (const src of [analytics.plausibleScriptSrc, analytics.umamiScriptSrc]) {
        if (!/^https:\/\//.test(src)) {
            return { error: "Adresy skriptů musí začínat https://." };
        }
    }

    try {
        await saveSiteSettings(settings);
        return { success: "Nastavení bylo uloženo." };
    } catch {
        return { error: "Uložení se nezdařilo. Zkontrolujte konfiguraci Redis." };
    }
}
