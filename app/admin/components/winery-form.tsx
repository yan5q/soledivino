"use client";

import Image from "next/image";
import Link from "next/link";
import { useActionState, useMemo, useState } from "react";
import { Button } from "@/app/components/button";
import type { Availability, CountryId, Product, Winery } from "@/app/lib/content-types";
import { AVAILABILITY_LABELS } from "@/app/lib/content-types";
import { COUNTRY_DEFINITIONS, COUNTRY_LABELS, COUNTRY_ORDER } from "@/app/lib/regions";
import { Field, FormStatus, Section, inputClassName, listValue } from "./form-fields";
import ImageUpload from "./image-upload";
import type { WineryFormState } from "../vinarstvi/actions";

type WineryFormProps = {
    winery?: Winery;
    /** Wines already linked to this winery (via winerySlug or legacy wineSlugs). */
    linkedWines?: Product[];
    action: (prevState: WineryFormState, formData: FormData) => Promise<WineryFormState>;
    submitLabel: string;
};

const initialState: WineryFormState = {};

export default function WineryForm({ winery, linkedWines = [], action, submitLabel }: WineryFormProps) {
    const [state, formAction, pending] = useActionState(action, initialState);
    const [logo, setLogo] = useState(winery?.logo ?? "");
    const [tileImage, setTileImage] = useState(winery?.tileImage ?? "");
    const [heroImage, setHeroImage] = useState(winery?.heroImage ?? "");
    const [gallery, setGallery] = useState<string[]>(winery?.galleryImages ?? []);
    const [country, setCountry] = useState<CountryId>(winery?.countrySlug ?? "italy");

    const regioneOptions = useMemo(
        () => [...COUNTRY_DEFINITIONS[country].regions].sort((a, b) => a.localeCompare(b, "cs")),
        [country],
    );

    return (
        <form action={formAction} className="max-w-2xl space-y-8">
            <input type="hidden" name="galleryImages" value={JSON.stringify(gallery)} />

            <div className="space-y-6">
                <Field label="Název" required>
                    <input name="name" defaultValue={winery?.name} required className={inputClassName} />
                </Field>

                <Field
                    label="Slug (adresa)"
                    hint="Na tento slug odkazují vína polem „Vinařství“. Prázdné = vytvoří se z názvu."
                >
                    <input name="slug" defaultValue={winery?.slug} className={inputClassName} />
                </Field>

                <div className="grid gap-6 md:grid-cols-2">
                    <Field label="Země" required>
                        <select
                            name="countrySlug"
                            value={country}
                            onChange={(event) => setCountry(event.target.value as CountryId)}
                            className={inputClassName}
                        >
                            {COUNTRY_ORDER.map((id) => (
                                <option key={id} value={id}>
                                    {COUNTRY_LABELS[id]}
                                </option>
                            ))}
                        </select>
                    </Field>
                    <Field label="Region (mapa)" hint="Správní region shodný s mapou a víny.">
                        <select
                            name="regione"
                            key={`regione-${country}`}
                            defaultValue={winery?.regione ?? ""}
                            className={inputClassName}
                        >
                            <option value="">— nevybráno —</option>
                            {regioneOptions.map((regione) => (
                                <option key={regione} value={regione}>
                                    {regione}
                                </option>
                            ))}
                        </select>
                    </Field>
                </div>

                <div className="grid gap-6 md:grid-cols-2">
                    <Field label="Podoblast" hint="Např. Barolo, Montalcino, Etna.">
                        <input name="subregion" defaultValue={winery?.subregion} className={inputClassName} />
                    </Field>
                    <Field label="Dostupnost">
                        <select
                            name="availability"
                            defaultValue={winery?.availability ?? ""}
                            className={inputClassName}
                        >
                            <option value="">— neuvedeno —</option>
                            {(Object.keys(AVAILABILITY_LABELS) as Availability[]).map((key) => (
                                <option key={key} value={key}>
                                    {AVAILABILITY_LABELS[key]}
                                </option>
                            ))}
                        </select>
                    </Field>
                </div>

                <Field label="Popis" required>
                    <textarea
                        name="description"
                        defaultValue={winery?.description}
                        required
                        rows={5}
                        className={`${inputClassName} resize-y`}
                    />
                </Field>
            </div>

            <Section title="Vinař a filozofie">
                <div className="grid gap-6 md:grid-cols-2">
                    <Field label="Vinař" hint="Pokud se liší od názvu usedlosti.">
                        <input name="winemaker" defaultValue={winery?.winemaker} className={inputClassName} />
                    </Field>
                    <Field label="Web vinařství">
                        <input
                            name="website"
                            type="url"
                            defaultValue={winery?.website}
                            placeholder="https://"
                            className={inputClassName}
                        />
                    </Field>
                </div>
                <Field label="Filozofie" hint="Jednověté motto na detail stránky.">
                    <input name="philosophy" defaultValue={winery?.philosophy} className={inputClassName} />
                </Field>
            </Section>

            <Section title="Odznaky a vyhledávání">
                <Field label="Certifikace" hint="Oddělte čárkou: Demeter, Biodynamika, Bio, Naturální.">
                    <input
                        name="certifications"
                        defaultValue={listValue(winery?.certifications)}
                        className={inputClassName}
                    />
                </Field>
                <Field label="Ocenění" hint="Oddělte čárkou, např. Tre Bicchieri.">
                    <input name="awards" defaultValue={listValue(winery?.awards)} className={inputClassName} />
                </Field>
                <Field
                    label="Klíčová slova pro hledání"
                    hint="Synonyma a varianty, oddělte čárkou — např. jméno vinaře."
                >
                    <input
                        name="searchKeywords"
                        defaultValue={listValue(winery?.searchKeywords)}
                        className={inputClassName}
                    />
                </Field>
            </Section>

            <Section title="Fotky">
                <ImageUpload name="logo" value={logo} onChange={setLogo} label="Logo (volitelné)" variant="logo" />
                <ImageUpload
                    name="tileImage"
                    value={tileImage}
                    onChange={setTileImage}
                    label="Fotka na mřížce *"
                    variant="landscape"
                />
                <ImageUpload
                    name="heroImage"
                    value={heroImage}
                    onChange={setHeroImage}
                    label="Hero fotka na detailu *"
                    variant="landscape"
                />

                <div className="space-y-3">
                    <p className="font-sans text-sm text-black/70">Galerie (vinice, sklep)</p>
                    {gallery.length > 0 ? (
                        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                            {gallery.map((url, index) => (
                                <li key={`${url}-${index}`} className="relative">
                                    <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-black/5">
                                        <Image src={url} alt="" fill className="object-cover" sizes="200px" />
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => setGallery(gallery.filter((_, i) => i !== index))}
                                        className="mt-1 font-sans text-xs text-red-700 hover:underline"
                                    >
                                        Odebrat
                                    </button>
                                </li>
                            ))}
                        </ul>
                    ) : null}
                    <ImageUpload
                        name="_galleryUpload"
                        value=""
                        onChange={(url) => {
                            if (url) setGallery((current) => [...current, url]);
                        }}
                        label="Přidat fotku do galerie"
                        variant="landscape"
                    />
                </div>
            </Section>

            <Section title="Vína vinařství">
                <p className="font-sans text-sm text-black/60">
                    Vína se přiřazují automaticky — u každého vína vyberte toto vinařství (pole „Vinařství“),
                    nebo použijte <code>winerySlug</code> v importu.
                </p>
                {linkedWines.length === 0 ? (
                    <p className="font-sans text-sm text-black/50">Zatím žádná přiřazená vína.</p>
                ) : (
                    <ul className="divide-y divide-black/5 rounded-2xl border border-black/10 bg-white">
                        {linkedWines.map((wine) => (
                            <li key={wine.id} className="flex items-center justify-between gap-3 px-4 py-3">
                                <span className="font-sans text-sm text-black">
                                    {wine.name} <span className="text-black/45">{wine.vintage}</span>
                                </span>
                                <Link
                                    href={`/admin/vina/${wine.id}`}
                                    className="font-sans text-sm text-black/70 underline-offset-2 hover:underline"
                                >
                                    Upravit
                                </Link>
                            </li>
                        ))}
                    </ul>
                )}
            </Section>

            <FormStatus error={state.error} success={state.success} />

            <Button type="submit" disabled={pending || !tileImage || !heroImage} className="w-full sm:w-auto">
                {pending ? "Ukládám…" : submitLabel}
            </Button>
        </form>
    );
}
