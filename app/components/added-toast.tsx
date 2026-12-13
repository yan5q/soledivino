"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { type AddedNotice, bottlesLabel, useWineSelection } from "../lib/wine-selection";

const VISIBLE_MS = 4500;

function ToastCard({ notice, total, onDone }: { notice: AddedNotice; total: number; onDone: () => void }) {
    const [leaving, setLeaving] = useState(false);
    const [paused, setPaused] = useState(false);

    return (
        <div
            role="status"
            aria-live="polite"
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
            onFocus={() => setPaused(true)}
            onBlur={() => setPaused(false)}
            onAnimationEnd={(event) => {
                if (leaving && event.target === event.currentTarget) onDone();
            }}
            className={`pointer-events-auto relative w-full overflow-hidden rounded-2xl bg-black text-white shadow-[0_24px_60px_-20px_rgba(0,0,0,0.55)] sm:w-[380px] ${
                leaving ? "toast-out" : "toast-in"
            }`}
        >
            <div className="flex items-stretch">
                <div
                    className="relative m-2 w-[64px] shrink-0 rounded-xl"
                    style={{ backgroundColor: notice.color ?? "#632734" }}
                >
                    {notice.image ? (
                        <Image src={notice.image} alt="" fill className="object-contain p-2" sizes="72px" />
                    ) : null}
                </div>

                <div className="min-w-0 flex-1 px-5 py-4">
                    <p className="font-sans text-sm text-white/50">Přidáno do poptávky</p>
                    <p className="mt-0.5 truncate font-serif text-xl leading-snug">{notice.name}</p>
                    <div className="mt-3 flex items-baseline justify-between gap-4">
                        <Link
                            href="/zadost"
                            onClick={() => setLeaving(true)}
                            className="font-sans text-sm text-white underline decoration-white/40 underline-offset-4 transition-colors hover:decoration-white"
                        >
                            Zobrazit poptávku
                        </Link>
                        <span className="font-sans text-sm text-white/50 tabular-nums">Celkem {bottlesLabel(total)}</span>
                    </div>
                </div>

                <button
                    type="button"
                    onClick={() => setLeaving(true)}
                    aria-label="Zavřít"
                    className="absolute top-2 right-2 flex h-8 w-8 items-center justify-center rounded-full text-white/50 hover:bg-white/10 transition-colors hover:text-white"
                >
                    <svg viewBox="0 0 24 24" fill="none" aria-hidden className="h-4 w-4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
                        <path d="M6 6l12 12M18 6 6 18" />
                    </svg>
                </button>
            </div>

            {/* Gold timer line; when it runs out the toast leaves. Pauses on hover/focus. */}
            <div
                className="toast-timer h-[2px] origin-left bg-[#9B7E3E]"
                style={{ animationDuration: `${VISIBLE_MS}ms`, animationPlayState: paused || leaving ? "paused" : "running" }}
                onAnimationEnd={(event) => {
                    event.stopPropagation();
                    setLeaving(true);
                }}
            />
        </div>
    );
}

export default function AddedToast() {
    const { lastAdded, dismissAdded, totalBottles } = useWineSelection();
    const pathname = usePathname() ?? "";

    // The inquiry page already shows the selection; admin has no cart.
    if (!lastAdded || pathname.startsWith("/zadost") || pathname.startsWith("/admin")) return null;

    return (
        <div className="pointer-events-none fixed inset-x-3 top-[76px] z-[80] flex justify-end sm:inset-x-auto sm:top-auto sm:right-6 sm:bottom-6">
            <ToastCard key={lastAdded.id} notice={lastAdded} total={totalBottles} onDone={dismissAdded} />
        </div>
    );
}
