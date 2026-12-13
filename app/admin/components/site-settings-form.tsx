"use client";

import { useActionState, useState } from "react";
import { Button } from "@/app/components/button";
import type { AnalyticsProvider, SiteSettings } from "@/app/lib/content-types";
import { saveSiteSettingsAction, type SiteSettingsFormState } from "../nastaveni/actions";
import { Field, FormStatus, Section, inputClassName } from "./form-fields";

const initialState: SiteSettingsFormState = {};

const PROVIDER_OPTIONS: { value: AnalyticsProvider; label: string; note: string }[] = [
    { value: "none", label: "Žádná", note: "Bez měření návštěvnosti." },
    {
        value: "plausible",
        label: "Plausible (doporučeno)",
        note: "Bez cookies → není potřeba cookie lišta. Měří návštěvnost, nejčtenější vína i odeslané poptávky.",
    },
    {
        value: "umami",
        label: "Umami",
        note: "Bez cookies → není potřeba cookie lišta. Lze provozovat i vlastním hostingem.",
    },
    {
        value: "ga4",
        label: "Google Analytics 4",
        note: "Používá cookies → web zobrazí opt-in lištu (Přijmout / Odmítnout) a GA4 se spustí až po souhlasu.",
    },
];

export default function SiteSettingsForm({ settings }: { settings: SiteSettings }) {
    const [state, formAction, pending] = useActionState(saveSiteSettingsAction, initialState);
    const [provider, setProvider] = useState<AnalyticsProvider>(settings.analytics.provider);
    const { analytics } = settings;

    return (
        <form action={formAction} className="max-w-2xl space-y-8">
            <Section title="Ověření věku (zákon č. 65/2017 Sb.)">
                <label className="flex items-center gap-3">
                    <input
                        type="checkbox"
                        name="ageGateEnabled"
                        defaultChecked={settings.ageGateEnabled}
                        className="h-4 w-4 rounded border-black/30"
                    />
                    <span className="font-sans text-sm text-black/80">
                        Zobrazit při první návštěvě dotaz „Je vám 18 a více let?“
                    </span>
                </label>
                <p className="font-sans text-xs text-black/50">
                    Checkbox 18+ ve formulářích je povinný vždy, nezávisle na tomto nastavení.
                </p>
            </Section>

            <Section title="Analytika">
                <div className="space-y-3">
                    {PROVIDER_OPTIONS.map((option) => (
                        <label
                            key={option.value}
                            className="flex cursor-pointer items-start gap-3 rounded-2xl border border-black/10 bg-white p-4"
                        >
                            <input
                                type="radio"
                                name="provider"
                                value={option.value}
                                checked={provider === option.value}
                                onChange={() => setProvider(option.value)}
                                className="mt-1"
                            />
                            <span>
                                <span className="block font-sans text-sm font-medium text-black">{option.label}</span>
                                <span className="block font-sans text-xs text-black/55">{option.note}</span>
                            </span>
                        </label>
                    ))}
                </div>

                <div className={provider === "plausible" ? "space-y-5" : "hidden"}>
                    <Field label="Doména webu" hint="Přesně jak je zadaná v Plausible, např. soledivino.cz.">
                        <input name="plausibleDomain" defaultValue={analytics.plausibleDomain} className={inputClassName} />
                    </Field>
                    <Field label="URL skriptu" hint="Výchozí cloud Plausible, nebo adresa vlastní instance.">
                        <input name="plausibleScriptSrc" defaultValue={analytics.plausibleScriptSrc} className={inputClassName} />
                    </Field>
                </div>

                <div className={provider === "umami" ? "space-y-5" : "hidden"}>
                    <Field label="Website ID">
                        <input name="umamiWebsiteId" defaultValue={analytics.umamiWebsiteId} className={inputClassName} />
                    </Field>
                    <Field label="URL skriptu">
                        <input name="umamiScriptSrc" defaultValue={analytics.umamiScriptSrc} className={inputClassName} />
                    </Field>
                </div>

                <div className={provider === "ga4" ? "space-y-5" : "hidden"}>
                    <Field label="Measurement ID" hint="Ve tvaru G-XXXXXXXXXX.">
                        <input name="ga4MeasurementId" defaultValue={analytics.ga4MeasurementId} className={inputClassName} />
                    </Field>
                </div>
            </Section>

            <FormStatus error={state.error} success={state.success} />

            <Button type="submit" disabled={pending} className="w-full sm:w-auto">
                {pending ? "Ukládám…" : "Uložit nastavení"}
            </Button>
        </form>
    );
}
