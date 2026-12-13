"use client";

import { useActionState, useState } from "react";
import { Button } from "@/app/components/button";
import type { SiteImages } from "@/app/lib/content-types";
import { saveSiteImagesAction, type SiteImagesFormState } from "../obrazky/actions";
import { FormStatus, Section } from "./form-fields";
import ImageUpload from "./image-upload";

const initialState: SiteImagesFormState = {};

type Slot = {
    key: keyof SiteImages;
    label: string;
    hint: string;
    variant: "portrait" | "landscape";
};

const GROUPS: { title: string; slots: Slot[] }[] = [
    {
        title: "Domovská stránka",
        slots: [
            { key: "homeHero", label: "Úvodní fotka", hint: "Za nadpisem „Ochutnejte slunce…“. Široká, ideálně 2400 × 940 px.", variant: "landscape" },
            { key: "philosophy", label: "Sekce Naše filozofie", hint: "Fotka vlevo od textu. Ideálně na šířku, min. 1600 px.", variant: "landscape" },
        ],
    },
    {
        title: "Detail vína",
        slots: [
            {
                key: "wineDetailHero",
                label: "Pozadí za lahví",
                hint: "Použije se, jen když vinařství vína nemá vlastní hero fotku.",
                variant: "landscape",
            },
        ],
    },
    {
        title: "Výchozí obrázky pro nové záznamy",
        slots: [
            { key: "winePlaceholder", label: "Láhev bez fotky", hint: "Pro víno z importu bez obrázku. PNG s průhledným pozadím.", variant: "portrait" },
            { key: "wineryTilePlaceholder", label: "Vinařství — mřížka", hint: "Pro vinařství z importu bez fotky.", variant: "landscape" },
            { key: "wineryHeroPlaceholder", label: "Vinařství — hero", hint: "Pro vinařství z importu bez fotky.", variant: "landscape" },
        ],
    },
];

export default function SiteImagesForm({ images, defaults }: { images: SiteImages; defaults: SiteImages }) {
    const [state, formAction, pending] = useActionState(saveSiteImagesAction, initialState);
    const [values, setValues] = useState<SiteImages>(images);

    return (
        <form action={formAction} className="max-w-2xl space-y-8">
            {GROUPS.map((group) => (
                <Section key={group.title} title={group.title}>
                    {group.slots.map((slot) => (
                        <div key={slot.key} className="space-y-2">
                            <ImageUpload
                                name={slot.key}
                                value={values[slot.key]}
                                onChange={(url) => setValues((current) => ({ ...current, [slot.key]: url }))}
                                label={slot.label}
                                variant={slot.variant}
                            />
                            <p className="font-sans text-xs text-black/45">{slot.hint}</p>
                            {values[slot.key] !== defaults[slot.key] ? (
                                <button
                                    type="button"
                                    onClick={() => setValues((current) => ({ ...current, [slot.key]: defaults[slot.key] }))}
                                    className="font-sans text-sm text-black/60 underline-offset-2 hover:underline"
                                >
                                    Vrátit výchozí obrázek
                                </button>
                            ) : null}
                        </div>
                    ))}
                </Section>
            ))}

            <FormStatus error={state.error} success={state.success} />

            <Button type="submit" disabled={pending} className="w-full sm:w-auto">
                {pending ? "Ukládám…" : "Uložit obrázky"}
            </Button>
        </form>
    );
}
