"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { QuantityStepper, type SelectableWine } from "./add-wine-button";
import { bottleFormatsOf } from "../lib/content-types";
import { useWineSelection } from "../lib/wine-selection";

/**
 * Mobile-only bar on the wine detail. Slides in once the main add button
 * (element with id `anchorId`) has scrolled above the viewport.
 */
export default function MobileInquiryBar({ wine, anchorId }: { wine: SelectableWine; anchorId: string }) {
    const { addWine, setQuantity, quantityOf } = useWineSelection();
    const [visible, setVisible] = useState(false);
    const format = bottleFormatsOf(wine)[0];
    const quantity = quantityOf(wine.slug, format);

    useEffect(() => {
        const anchor = document.getElementById(anchorId);
        if (!anchor) return;
        let frame = 0;
        // Scroll listener rather than IntersectionObserver: jumps (restored scroll, anchors) skip the threshold.
        const check = () => {
            frame = 0;
            setVisible(anchor.getBoundingClientRect().bottom < 0);
        };
        const onScroll = () => {
            if (!frame) frame = requestAnimationFrame(check);
        };
        window.addEventListener("scroll", onScroll, { passive: true });
        onScroll();
        return () => {
            window.removeEventListener("scroll", onScroll);
            cancelAnimationFrame(frame);
        };
    }, [anchorId]);

    return (
        <div
            aria-hidden={!visible}
            inert={!visible}
            className={`fixed inset-x-0 bottom-0 z-40 border-t border-[#1D1D1D]/10 bg-white/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur transition-transform duration-500 md:hidden ${
                visible ? "translate-y-0" : "translate-y-full"
            }`}
        >
            <div className="flex items-center gap-3">
                <div className="min-w-0 flex-1">
                    <p className="truncate font-serif text-lg leading-tight text-[#1D1D1D]">{wine.name}</p>
                    {quantity > 0 ? (
                        <Link href="/zadost" className="font-sans text-sm text-[#632734] underline underline-offset-4">
                            Zobrazit poptávku
                        </Link>
                    ) : (
                        <p className="font-sans text-sm text-[#1D1D1D]/50">{format}</p>
                    )}
                </div>
                {quantity > 0 ? (
                    <QuantityStepper
                        size="sm"
                        value={quantity}
                        onChange={(value) => setQuantity(wine.slug, format, value)}
                        label={`Počet lahví ${wine.name}`}
                    />
                ) : (
                    <button
                        type="button"
                        onClick={() => addWine(wine, format, 1)}
                        className="h-11 shrink-0 rounded-xl bg-black px-5 font-sans text-sm text-white transition-colors hover:bg-black/90"
                    >
                        Přidat do poptávky
                    </button>
                )}
            </div>
        </div>
    );
}
