"use client";

import Link from "next/link";
import { useState } from "react";
import { Button } from "./button";
import { bottleFormatsOf } from "../lib/content-types";
import { MAX_QUANTITY, clampQuantity, useWineSelection } from "../lib/wine-selection";

export type SelectableWine = {
    slug: string;
    name: string;
    image?: string;
    color?: string;
    bottleFormats?: string[];
};

type StepperProps = {
    value: number;
    onChange: (value: number) => void;
    label: string;
    tone?: "light" | "dark";
    size?: "sm" | "md";
    className?: string;
    /** Part of a joined control: no own border/radius, the parent frames it. */
    flush?: boolean;
};

/** `− n +` with a typeable number. Going below 1 calls onChange(0) (= remove). */
export function QuantityStepper({
    value,
    onChange,
    label,
    tone = "light",
    size = "md",
    flush = false,
    className,
}: StepperProps) {
    const [draft, setDraft] = useState<string | null>(null);
    const dark = tone === "dark";
    const height = size === "sm" ? "h-9" : "h-12";
    const buttonWidth = size === "sm" ? "w-9" : "w-12";

    const commit = (raw: string) => {
        setDraft(null);
        const parsed = Number.parseInt(raw, 10);
        if (Number.isNaN(parsed)) return;
        onChange(clampQuantity(parsed));
    };

    const buttonClass = [
        "flex shrink-0 items-center justify-center font-sans text-xl leading-none transition-colors",
        buttonWidth,
        dark ? "text-white hover:bg-white/10" : "text-black hover:bg-black/5",
    ].join(" ");

    return (
        <div
            role="group"
            aria-label={label}
            className={[
                "inline-flex items-stretch overflow-hidden",
                flush ? "" : "rounded-xl border",
                flush ? "" : height,
                dark ? "border-white/25 bg-black" : "border-black bg-white",
                className,
            ]
                .filter(Boolean)
                .join(" ")}
        >
            <button
                type="button"
                className={buttonClass}
                onClick={() => onChange(value - 1)}
                aria-label={value <= 1 ? "Odebrat z poptávky" : "Ubrat lahev"}
            >
                −
            </button>
            <input
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                aria-label="Počet lahví"
                value={draft ?? String(value)}
                onChange={(event) => setDraft(event.target.value.replace(/[^0-9]/g, "").slice(0, 3))}
                onBlur={(event) => commit(event.target.value)}
                onKeyDown={(event) => {
                    if (event.key === "Enter") {
                        event.preventDefault();
                        commit(event.currentTarget.value);
                    }
                }}
                className={[
                    "w-12 min-w-0 bg-transparent text-center font-sans text-base tabular-nums outline-none",
                    dark ? "text-white" : "text-black",
                ].join(" ")}
            />
            <button
                type="button"
                className={buttonClass}
                onClick={() => onChange(Math.min(MAX_QUANTITY, value + 1))}
                aria-label="Přidat lahev"
            >
                +
            </button>
        </div>
    );
}

type FormatPickerProps = {
    formats: string[];
    value: string;
    onChange: (format: string) => void;
};

export function FormatPicker({ formats, value, onChange }: FormatPickerProps) {
    if (formats.length < 2) return null;

    return (
        <div role="radiogroup" aria-label="Formát lahve" className="flex flex-wrap gap-2">
            {formats.map((format) => {
                const active = format === value;
                return (
                    <button
                        key={format}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => onChange(format)}
                        className={[
                            "rounded-full border px-4 py-1.5 font-sans text-sm transition-colors",
                            active
                                ? "border-black bg-black text-white"
                                : "border-black/25 bg-white text-black hover:border-black",
                        ].join(" ")}
                    >
                        {format}
                    </button>
                );
            })}
        </div>
    );
}

type AddWineButtonProps = {
    wine: SelectableWine;
    className?: string;
};

/** Wine detail: format choice + "Přidat do poptávky" that turns into a stepper. */
export default function AddWineButton({ wine, className }: AddWineButtonProps) {
    const { addWine, setQuantity, quantityOf, totalBottles } = useWineSelection();
    const formats = bottleFormatsOf(wine);
    const [format, setFormat] = useState(formats[0]);
    const quantity = quantityOf(wine.slug, format);

    return (
        <div className={["flex flex-col items-center gap-4 md:items-start", className].filter(Boolean).join(" ")}>
            <FormatPicker formats={formats} value={format} onChange={setFormat} />

            {quantity === 0 ? (
                <Button
                    type="button"
                    onClick={() => addWine(wine, format, 1)}
                    className="h-12 w-full max-w-[320px] rounded-xl text-lg font-semibold"
                >
                    Přidat do poptávky
                </Button>
            ) : (
                <div className="flex w-full max-w-[320px] flex-col items-center gap-2 md:items-start">
                    <div className="flex w-full items-center gap-3">
                        <QuantityStepper
                            value={quantity}
                            onChange={(value) => setQuantity(wine.slug, format, value)}
                            label={`Počet lahví ${wine.name} (${format})`}
                            className="flex-1 justify-between"
                        />
                    </div>
                    <Link
                        href="/zadost"
                        className="font-sans text-sm text-[#632734] underline underline-offset-4 hover:opacity-80"
                    >
                        Ve výběru · zobrazit poptávku ({totalBottles})
                    </Link>
                </div>
            )}
        </div>
    );
}

function PlusIcon() {
    return (
        <svg
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden
            className="h-[18px] w-[18px]"
            stroke="currentColor"
            strokeWidth="2.25"
            strokeLinecap="round"
        >
            <path d="M12 5v14M5 12h14" />
        </svg>
    );
}

type AddWineIconButtonProps = {
    wine: SelectableWine;
    className?: string;
};

/** Compact variant for the catalog side panel: "+" that becomes a dark stepper. */
export function AddWineIconButton({ wine, className }: AddWineIconButtonProps) {
    const { addWine, setQuantity, quantityOf } = useWineSelection();
    const format = bottleFormatsOf(wine)[0];
    const quantity = quantityOf(wine.slug, format);
    const [isFlashing, setIsFlashing] = useState(false);

    if (quantity > 0) {
        return (
            <QuantityStepper
                value={quantity}
                onChange={(value) => setQuantity(wine.slug, format, value)}
                label={`Počet lahví ${wine.name}`}
                tone="dark"
                flush
                className={[className]
                    .filter(Boolean)
                    .join(" ")}
            />
        );
    }

    return (
        <button
            type="button"
            onClick={() => {
                addWine(wine, format, 1);
                setIsFlashing(true);
                window.setTimeout(() => setIsFlashing(false), 260);
            }}
            aria-label={`Přidat ${wine.name} do poptávky`}
            className={[
                "flex w-14 shrink-0 cursor-pointer items-center justify-center text-white transition-colors duration-200 hover:bg-black/90",
                isFlashing ? "bg-[#9B7E3E]" : "bg-black",
                className,
            ]
                .filter(Boolean)
                .join(" ")}
        >
            <PlusIcon />
        </button>
    );
}
