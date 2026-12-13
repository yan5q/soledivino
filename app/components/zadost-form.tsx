"use client";

import Image from "next/image";
import Link from "next/link";
import { useActionState, useId, useMemo, useRef, useState } from "react";
import { Button } from "./button";
import ConsentFields from "./consent-fields";
import { QuantityStepper } from "./add-wine-button";
import { trackEvent } from "../lib/analytics";
import { DEFAULT_BOTTLE_FORMAT } from "../lib/content-types";
import { matchesQuery } from "../lib/search";
import { bottlesLabel, useWineSelection } from "../lib/wine-selection";
import { submitInquiryAction, type InquiryFormState } from "../zadost/actions";

/** Lightweight wine shape sent to the client for listing + search. */
export type CatalogWine = {
    slug: string;
    name: string;
    vintage: string;
    image: string;
    color: string;
    wineryName?: string;
    winerySlug?: string;
    bottleFormats: string[];
    onRequest: boolean;
    haystack: string;
};

type ZadostFormProps = {
    enabled: boolean;
    disabledMessage: string;
    catalog: CatalogWine[];
    prefillWinery?: { slug: string; name: string } | null;
};

const initialActionState: InquiryFormState = {};

const fieldClassName =
    "w-full rounded-xl border border-black bg-white px-4 py-3 font-sans text-base text-black outline-none transition-colors focus:border-black";

const labelClassName =
    "flex flex-col gap-1 sm:grid sm:grid-cols-[110px_minmax(0,1fr)] sm:items-center sm:gap-4";

const labelTextClassName = "font-sans text-lg text-black sm:text-right";

function SectionTitle({ step, children }: { step: number; children: React.ReactNode }) {
    return (
        <h2 className="flex items-baseline gap-3 font-serif text-2xl text-black md:text-3xl">
            <span className="font-sans text-sm text-black/40">{step}.</span>
            {children}
        </h2>
    );
}

function WineSearch({
    catalog,
    onPick,
    inputRef,
}: {
    catalog: CatalogWine[];
    onPick: (wine: CatalogWine) => void;
    inputRef: React.RefObject<HTMLInputElement | null>;
}) {
    const [query, setQuery] = useState("");
    const [open, setOpen] = useState(false);
    const [active, setActive] = useState(0);
    const listId = useId();

    const results = useMemo(() => {
        if (query.trim().length < 2) return [];
        return catalog.filter((wine) => matchesQuery(wine.haystack, query)).slice(0, 8);
    }, [catalog, query]);

    const pick = (wine: CatalogWine) => {
        onPick(wine);
        setQuery("");
        setActive(0);
        inputRef.current?.focus();
    };

    return (
        <div className="relative">
            <label htmlFor={`${listId}-input`} className="sr-only">
                Hledat víno
            </label>
            <input
                id={`${listId}-input`}
                ref={inputRef}
                type="search"
                role="combobox"
                aria-expanded={open && results.length > 0}
                aria-controls={listId}
                aria-autocomplete="list"
                autoComplete="off"
                placeholder="Hledejte podle názvu vína, vinařství nebo odrůdy…"
                value={query}
                onChange={(event) => {
                    setQuery(event.target.value);
                    setOpen(true);
                    setActive(0);
                }}
                onFocus={() => setOpen(true)}
                onBlur={() => window.setTimeout(() => setOpen(false), 150)}
                onKeyDown={(event) => {
                    if (!results.length) return;
                    if (event.key === "ArrowDown") {
                        event.preventDefault();
                        setActive((index) => (index + 1) % results.length);
                    } else if (event.key === "ArrowUp") {
                        event.preventDefault();
                        setActive((index) => (index - 1 + results.length) % results.length);
                    } else if (event.key === "Enter") {
                        event.preventDefault();
                        pick(results[active]);
                    } else if (event.key === "Escape") {
                        setOpen(false);
                    }
                }}
                className={fieldClassName}
            />

            {open && query.trim().length >= 2 ? (
                <ul
                    id={listId}
                    role="listbox"
                    className="absolute inset-x-0 top-full z-20 mt-2 max-h-[360px] overflow-y-auto rounded-xl border border-black bg-white shadow-xl"
                >
                    {results.length === 0 ? (
                        <li className="px-4 py-3 font-sans text-sm text-black/55">Nic jsme nenašli.</li>
                    ) : (
                        results.map((wine, index) => (
                            <li
                                key={wine.slug}
                                role="option"
                                aria-selected={index === active}
                                onMouseDown={(event) => event.preventDefault()}
                                onClick={() => pick(wine)}
                                onMouseEnter={() => setActive(index)}
                                className={`flex cursor-pointer items-center gap-3 px-4 py-2.5 ${
                                    index === active ? "bg-black/5" : ""
                                }`}
                            >
                                <div className="relative h-12 w-8 shrink-0">
                                    <Image src={wine.image} alt="" fill className="object-contain" sizes="32px" />
                                </div>
                                <div className="min-w-0 flex-1">
                                    {wine.wineryName ? (
                                        <p className="truncate font-sans text-xs text-black/50">{wine.wineryName}</p>
                                    ) : null}
                                    <p className="truncate font-sans text-base text-black">
                                        {wine.name} <span className="text-black/45">{wine.vintage}</span>
                                    </p>
                                </div>
                                <span className="shrink-0 font-sans text-sm text-[#632734]">+ Přidat</span>
                            </li>
                        ))
                    )}
                </ul>
            ) : null}
        </div>
    );
}

export default function ZadostForm({ enabled, disabledMessage, catalog, prefillWinery }: ZadostFormProps) {
    const { selectedWines, totalBottles, addWine, setQuantity, removeWine, clearWines } = useWineSelection();
    const [formKey, setFormKey] = useState(0);
    const [winery, setWinery] = useState(prefillWinery ?? null);
    const searchRef = useRef<HTMLInputElement>(null);
    const [state, formAction, pending] = useActionState(
        async (previous: InquiryFormState, formData: FormData) => {
            const result = await submitInquiryAction(previous, formData);
            if (result.sentAt) {
                trackEvent("Poptávka odeslána", { lahve: totalBottles, polozky: selectedWines.length });
                clearWines();
                setWinery(null);
                // Remount the uncontrolled fields to clear them.
                setFormKey((key) => key + 1);
            }
            return result;
        },
        initialActionState,
    );

    const bySlug = useMemo(() => new Map(catalog.map((wine) => [wine.slug, wine])), [catalog]);
    const wineryWines = useMemo(
        () => (winery ? catalog.filter((wine) => wine.winerySlug === winery.slug) : []),
        [catalog, winery],
    );

    if (!enabled) {
        return (
            <div className="mx-auto w-full max-w-5xl rounded-xl border border-black/15 bg-black/[0.02] px-6 py-10 text-center">
                <p className="font-sans text-base text-black/70">{disabledMessage}</p>
            </div>
        );
    }

    const addFromCatalog = (wine: CatalogWine) => {
        addWine({ slug: wine.slug, name: wine.name }, wine.bottleFormats[0] ?? DEFAULT_BOTTLE_FORMAT, 1);
    };

    const changeFormat = (slug: string, name: string, from: string, to: string, quantity: number) => {
        if (from === to) return;
        removeWine(slug, from);
        addWine({ slug, name }, to, quantity);
    };

    return (
        <form key={formKey} action={formAction} className="mx-auto w-full max-w-4xl space-y-14">
            <input type="hidden" name="wines" value={JSON.stringify(selectedWines)} />
            <input type="hidden" name="winery" value={winery?.slug ?? ""} />

            <div className="absolute -left-[9999px]" aria-hidden>
                <label>
                    Website
                    <input type="text" name="website" tabIndex={-1} autoComplete="off" />
                </label>
            </div>

            {/* 1. Selected wines */}
            <section className="space-y-6">
                <SectionTitle step={1}>Vybraná vína</SectionTitle>

                {winery ? (
                    <div className="rounded-xl border border-[#632734]/30 bg-[#632734]/[0.04] p-5">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                            <p className="font-sans text-base text-black">
                                Poptávka vín z vinařství <strong className="font-serif text-lg">{winery.name}</strong>
                            </p>
                            <button
                                type="button"
                                onClick={() => setWinery(null)}
                                className="font-sans text-sm text-black/50 underline underline-offset-2 hover:text-black"
                            >
                                Zrušit
                            </button>
                        </div>
                        {wineryWines.length > 0 ? (
                            <div className="mt-4 flex flex-wrap gap-2">
                                {wineryWines.map((wine) => {
                                    const inSelection = selectedWines.some((item) => item.slug === wine.slug);
                                    return (
                                        <button
                                            key={wine.slug}
                                            type="button"
                                            onClick={() => addFromCatalog(wine)}
                                            className={`rounded-full border px-4 py-1.5 font-sans text-sm transition-colors ${
                                                inSelection
                                                    ? "border-black bg-black text-white"
                                                    : "border-black/30 bg-white text-black hover:border-black"
                                            }`}
                                        >
                                            {inSelection ? "✓ " : "+ "}
                                            {wine.name} {wine.vintage}
                                        </button>
                                    );
                                })}
                            </div>
                        ) : (
                            <p className="mt-2 font-sans text-sm text-black/55">
                                Napište nám do poznámky, o která vína máte zájem.
                            </p>
                        )}
                    </div>
                ) : null}

                {selectedWines.length === 0 ? (
                    <p className="rounded-xl border border-dashed border-black/25 px-5 py-6 font-sans text-base text-black/55">
                        Zatím nemáte vybraná žádná vína. Najděte je níže, nebo je přidejte tlačítkem „Přidat do
                        poptávky“ u vína v katalogu.
                    </p>
                ) : (
                    <ul className="divide-y divide-black/10 rounded-xl border border-black">
                        {selectedWines.map((item) => {
                            const wine = bySlug.get(item.slug);
                            const formats = wine?.bottleFormats ?? [item.format];
                            const formatOptions = formats.includes(item.format) ? formats : [item.format, ...formats];
                            return (
                                <li
                                    key={`${item.slug}-${item.format}`}
                                    className="grid grid-cols-[48px_minmax(0,1fr)_auto] items-center gap-x-4 gap-y-3 px-4 py-4 sm:grid-cols-[56px_minmax(0,1fr)_auto_auto_auto] sm:px-5"
                                >
                                    <div
                                        className="relative h-16 w-12 overflow-hidden rounded-md sm:w-14"
                                        style={{ backgroundColor: wine ? `${wine.color}22` : undefined }}
                                    >
                                        {wine ? (
                                            <Image src={wine.image} alt="" fill className="object-contain" sizes="56px" />
                                        ) : null}
                                    </div>
                                    <div className="min-w-0">
                                        {wine?.wineryName ? (
                                            <p className="truncate font-sans text-xs text-black/50">{wine.wineryName}</p>
                                        ) : null}
                                        <p className="font-serif text-lg leading-tight text-black">
                                            {wine ? (
                                                <Link href={`/about-wine/${wine.slug}`} className="hover:underline">
                                                    {wine.name}
                                                </Link>
                                            ) : (
                                                item.name
                                            )}
                                            {wine?.vintage ? (
                                                <span className="font-sans text-base text-black/50"> {wine.vintage}</span>
                                            ) : null}
                                        </p>
                                        {wine?.onRequest ? (
                                            <p className="font-sans text-xs text-[#632734]">Na vyžádání</p>
                                        ) : null}
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => removeWine(item.slug, item.format)}
                                        className="justify-self-end font-sans text-2xl leading-none text-[#C62828] transition-opacity hover:opacity-70 sm:order-last"
                                        aria-label={`Odebrat ${item.name}`}
                                    >
                                        ×
                                    </button>
                                    <div className="col-span-3 flex flex-wrap items-center gap-3 sm:col-span-1 sm:contents">
                                        {formatOptions.length > 1 ? (
                                            <select
                                                aria-label="Formát lahve"
                                                value={item.format}
                                                onChange={(event) =>
                                                    changeFormat(item.slug, item.name, item.format, event.target.value, item.quantity)
                                                }
                                                className="h-12 rounded-xl border border-black bg-white px-3 font-sans text-sm"
                                            >
                                                {formatOptions.map((format) => (
                                                    <option key={format} value={format}>
                                                        {format}
                                                    </option>
                                                ))}
                                            </select>
                                        ) : (
                                            <span className="font-sans text-sm text-black/60">{item.format}</span>
                                        )}
                                        <QuantityStepper
                                            value={item.quantity}
                                            onChange={(value) => setQuantity(item.slug, item.format, value)}
                                            label={`Počet lahví ${item.name}`}
                                        />
                                    </div>
                                </li>
                            );
                        })}
                    </ul>
                )}

                <div className="flex flex-wrap items-center justify-between gap-4">
                    <button
                        type="button"
                        onClick={() => searchRef.current?.focus()}
                        className="font-sans text-base text-[#632734] underline-offset-4 hover:underline"
                    >
                        + Přidat další víno
                    </button>
                    {totalBottles > 0 ? (
                        <p className="font-serif text-xl text-black">Celkem: {bottlesLabel(totalBottles)}</p>
                    ) : null}
                </div>

                <WineSearch catalog={catalog} onPick={addFromCatalog} inputRef={searchRef} />
                <p className="font-sans text-sm text-black/50">
                    Nebo procházejte{" "}
                    <Link href="/products" className="underline underline-offset-2">
                        celý katalog
                    </Link>{" "}
                    a{" "}
                    <Link href="/vinarstvi" className="underline underline-offset-2">
                        vinařství
                    </Link>
                    .
                </p>
            </section>

            {/* 2. Advice */}
            <section className="space-y-4">
                <SectionTitle step={2}>Nevíte přesně, co vybrat?</SectionTitle>
                <textarea
                    name="adviceNote"
                    rows={3}
                    placeholder="Napište nám styl nebo příležitost — např. „6 lahví k večeři s přáteli, spíš lehčí červená, rozpočet do…“"
                    className={`${fieldClassName} resize-y`}
                />
            </section>

            {/* 3. Contact */}
            <section className="space-y-6">
                <SectionTitle step={3}>Kontaktní údaje</SectionTitle>
                <div className="space-y-5">
                    <label className={labelClassName}>
                        <span className={labelTextClassName}>Jméno *</span>
                        <input type="text" name="name" className={fieldClassName} autoComplete="name" required />
                    </label>

                    <label className={labelClassName}>
                        <span className={labelTextClassName}>E-mail *</span>
                        <input type="email" name="email" className={fieldClassName} autoComplete="email" required />
                    </label>

                    <label className={labelClassName}>
                        <span className={labelTextClassName}>Telefon</span>
                        <input type="tel" name="phone" className={fieldClassName} autoComplete="tel" />
                    </label>

                    <label className="flex flex-col gap-1 sm:grid sm:grid-cols-[110px_minmax(0,1fr)] sm:items-start sm:gap-4">
                        <span className={`${labelTextClassName} sm:pt-3`}>Poznámka</span>
                        <textarea
                            name="note"
                            rows={4}
                            placeholder="Termín, adresa doručení, firemní fakturace…"
                            className={`${fieldClassName} resize-y`}
                        />
                    </label>
                </div>

                <ConsentFields purpose="vyřízení poptávky" />
            </section>

            {state.error ? (
                <p className="rounded-xl bg-red-50 px-4 py-3 text-center font-sans text-sm text-red-700" role="alert">
                    {state.error}
                </p>
            ) : null}

            {state.success ? (
                <p className="rounded-xl bg-green-50 px-4 py-3 text-center font-sans text-base text-green-800" role="status">
                    {state.success}
                </p>
            ) : null}

            <Button type="submit" disabled={pending} className="w-full rounded-xl py-5 text-lg">
                {pending ? "Odesílám…" : "Odeslat nezávaznou poptávku"}
            </Button>
        </form>
    );
}
