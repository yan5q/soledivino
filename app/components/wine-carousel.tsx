"use client";

import Image from "next/image";
import Link from "next/link";
import { ButtonLink } from "./button";
import { useEffect, useMemo, useRef, useState, type TouchEvent } from "react";
import type { CarouselItem } from "../lib/content-types";

type WineCarouselProps = {
    items: CarouselItem[];
};

const TRANSITION_MS = 450;

function MobileNavButton({
    direction,
    onClick,
}: {
    direction: "prev" | "next";
    onClick: () => void;
}) {
    return (
        <button
            type="button"
            onClick={onClick}
            className="relative z-20 shrink-0 cursor-pointer p-1 text-2xl text-white transition hover:opacity-80"
            aria-label={direction === "prev" ? "Předchozí víno" : "Další víno"}
        >
            <span aria-hidden>{direction === "prev" ? "‹" : "›"}</span>
        </button>
    );
}

export default function WineCarousel({ items }: WineCarouselProps) {
    const wines = items;
    const [activeIndex, setActiveIndex] = useState(0);
    const [prevIndex, setPrevIndex] = useState(0);
    const [direction, setDirection] = useState<"next" | "prev">("next");
    const [isAnimating, setIsAnimating] = useState(false);
    const [transitionKey, setTransitionKey] = useState(0);
    const activeIndexRef = useRef(0);

    const activeWine = useMemo(() => wines[activeIndex], [wines, activeIndex]);
    const prevWine = useMemo(() => wines[prevIndex], [wines, prevIndex]);

    const startTransition = (nextIndex: number, dir: "next" | "prev") => {
        if (nextIndex === activeIndexRef.current) {
            return;
        }

        setDirection(dir);
        setPrevIndex(activeIndexRef.current);
        activeIndexRef.current = nextIndex;
        setActiveIndex(nextIndex);
        setIsAnimating(true);
        setTransitionKey((current) => current + 1);
    };

    const goToPrevious = () => {
        const next = (activeIndexRef.current - 1 + wines.length) % wines.length;
        startTransition(next, "prev");
    };

    const goToNext = () => {
        const next = (activeIndexRef.current + 1) % wines.length;
        startTransition(next, "next");
    };

    const touchStartX = useRef<number | null>(null);
    const touchDeltaX = useRef(0);

    useEffect(() => {
        if (!isAnimating) {
            return;
        }

        const timer = window.setTimeout(() => setIsAnimating(false), TRANSITION_MS);
        return () => window.clearTimeout(timer);
    }, [isAnimating, transitionKey]);

    const onTouchStart = (event: TouchEvent) => {
        touchStartX.current = event.touches[0]?.clientX ?? null;
        touchDeltaX.current = 0;
    };

    const onTouchMove = (event: TouchEvent) => {
        if (touchStartX.current == null) {
            return;
        }
        touchDeltaX.current = (event.touches[0]?.clientX ?? touchStartX.current) - touchStartX.current;
    };

    const onTouchEnd = () => {
        if (touchStartX.current == null) {
            return;
        }

        const delta = touchDeltaX.current;
        touchStartX.current = null;
        touchDeltaX.current = 0;

        if (Math.abs(delta) < 48) {
            return;
        }

        if (delta < 0) {
            goToNext();
        } else {
            goToPrevious();
        }
    };

    const enterClass = direction === "next" ? "wine-carousel-enter-next" : "wine-carousel-enter-prev";
    const exitClass = direction === "next" ? "wine-carousel-exit-next" : "wine-carousel-exit-prev";
    const showPrevious = isAnimating && prevIndex !== activeIndex;

    if (wines.length === 0 || !activeWine) {
        return null;
    }

    return (
        <section className="relative w-full md:aspect-64/25 md:min-h-[480px]">
            <div
                className="relative transition-colors duration-500 md:h-full md:overflow-hidden"
                style={{ backgroundColor: activeWine.color }}
            >
                <div className="pointer-events-none absolute inset-0 bg-linear-to-br from-black/10 via-transparent to-black/25" />

                {/* Mobile layout */}
                <div
                    className="relative z-10 touch-pan-y md:hidden"
                    onTouchStart={onTouchStart}
                    onTouchMove={onTouchMove}
                    onTouchEnd={onTouchEnd}
                >
                    <div className="flex items-center justify-between px-4 pt-5">
                        <MobileNavButton direction="prev" onClick={goToPrevious} />
                        <div className="flex gap-1.5">
                            {wines.map((wine, index) => (
                                <button
                                    key={wine.id}
                                    type="button"
                                    onClick={() =>
                                        startTransition(
                                            index,
                                            index > activeIndexRef.current ? "next" : "prev",
                                        )
                                    }
                                    className={`h-1 rounded-full transition-all ${
                                        index === activeIndex ? "w-5 bg-white" : "w-1.5 bg-white/35"
                                    }`}
                                    aria-label={`Přejít na ${wine.name}`}
                                    aria-current={index === activeIndex ? "true" : undefined}
                                />
                            ))}
                        </div>
                        <MobileNavButton direction="next" onClick={goToNext} />
                    </div>

                    <div className="flex justify-center px-4 pt-3">
                        <div className="relative flex min-h-[min(40dvh,360px)] items-end justify-center">
                            {showPrevious ? (
                                <Image
                                    key={`exit-${transitionKey}-${prevIndex}`}
                                    src={prevWine.image}
                                    alt={prevWine.name}
                                    width={400}
                                    height={1000}
                                    priority
                                    className={`pointer-events-none absolute bottom-0 left-1/2 h-auto max-h-[min(40dvh,360px)] w-[min(52vw,210px)] -translate-x-1/2 object-contain drop-shadow-2xl ${exitClass}`}
                                />
                            ) : null}
                            <Image
                                key={`enter-${transitionKey}-${activeIndex}`}
                                src={activeWine.image}
                                alt={activeWine.name}
                                width={400}
                                height={1000}
                                priority
                                className={`h-auto max-h-[min(40dvh,360px)] w-[min(52vw,210px)] object-contain drop-shadow-2xl ${
                                    isAnimating ? enterClass : ""
                                }`}
                            />
                        </div>
                    </div>

                    <div className="px-5 pb-6 pt-5 text-white">
                        <h2 className="font-serif text-2xl leading-tight">{activeWine.name}</h2>
                        <p className="mt-3 line-clamp-3 font-sans text-sm leading-relaxed text-white">
                            {activeWine.description}
                        </p>
                        <div className="mt-5 flex items-center gap-3">
                            <ButtonLink
                                href={`/vina?wine=${activeWine.productSlug}`}
                                variant="black"
                                className="flex-1"
                            >
                                Přidat
                            </ButtonLink>
                            <Link
                                href={`/vina/${activeWine.productSlug}`}
                                className="shrink-0 px-2 font-sans text-sm text-white underline underline-offset-4"
                            >
                                Více
                            </Link>
                        </div>
                    </div>
                </div>

                {/* Desktop layout */}
                <div className="relative z-10 mx-auto hidden h-full max-w-7xl flex-row items-center justify-between gap-12 px-24 py-12 md:flex lg:px-28">
                    <div className="w-1/2 space-y-6 text-white">
                        <p className="font-serif text-3xl leading-tight lg:text-4xl">{activeWine.name}</p>
                        <p className="max-w-md font-sans text-base lg:text-lg">{activeWine.description}</p>

                        <div className="flex flex-col gap-8 sm:items-start">
                            <Link
                                href={`/vina/${activeWine.productSlug}`}
                                className="font-sans text-lg text-white underline"
                            >
                                Více o produktu
                            </Link>
                            <ButtonLink href={`/vina?wine=${activeWine.productSlug}`} variant="black">
                                Přidat
                            </ButtonLink>
                        </div>
                    </div>

                    <div className="flex w-1/2 justify-center">
                        <div className="relative aspect-2/5 w-[360px] drop-shadow-2xl lg:w-[420px]">
                            {showPrevious ? (
                                <div
                                    key={`exit-d-${transitionKey}-${prevIndex}`}
                                    className={`pointer-events-none absolute inset-0 ${exitClass}`}
                                >
                                    <Image
                                        src={prevWine.image}
                                        alt={prevWine.name}
                                        fill
                                        priority
                                        className="object-contain"
                                        sizes="(min-width: 1024px) 420px, 360px"
                                    />
                                </div>
                            ) : null}
                            <div
                                key={`enter-d-${transitionKey}-${activeIndex}`}
                                className={`pointer-events-none absolute inset-0 ${
                                    isAnimating ? enterClass : "opacity-100"
                                }`}
                            >
                                <Image
                                    src={activeWine.image}
                                    alt={activeWine.name}
                                    fill
                                    priority
                                    className="object-contain"
                                    sizes="(min-width: 1024px) 420px, 360px"
                                />
                            </div>
                        </div>
                    </div>
                </div>

                <button
                    type="button"
                    onClick={goToPrevious}
                    className="absolute left-4 top-1/2 z-20 hidden -translate-y-1/2 cursor-pointer p-3 text-4xl text-white transition md:block md:left-8 md:text-5xl"
                    aria-label="Předchozí víno"
                >
                    <span aria-hidden>&lsaquo;</span>
                </button>
                <button
                    type="button"
                    onClick={goToNext}
                    className="absolute right-4 top-1/2 z-20 hidden -translate-y-1/2 cursor-pointer p-3 text-4xl text-white transition md:block md:right-8 md:text-5xl"
                    aria-label="Další víno"
                >
                    <span aria-hidden>&rsaquo;</span>
                </button>
            </div>
            <style jsx global>{`
                .wine-carousel-enter-next,
                .wine-carousel-enter-prev,
                .wine-carousel-exit-next,
                .wine-carousel-exit-prev {
                    animation-duration: 450ms;
                    animation-timing-function: ease;
                    animation-fill-mode: forwards;
                }

                .wine-carousel-enter-next,
                .wine-carousel-enter-prev {
                    animation-name: wine-fade-in;
                }
                .wine-carousel-exit-next,
                .wine-carousel-exit-prev {
                    animation-name: wine-fade-out;
                }

                @media (min-width: 768px) {
                    .wine-carousel-enter-next {
                        animation-name: wine-in-right;
                    }
                    .wine-carousel-enter-prev {
                        animation-name: wine-in-left;
                    }
                    .wine-carousel-exit-next {
                        animation-name: wine-out-left;
                    }
                    .wine-carousel-exit-prev {
                        animation-name: wine-out-right;
                    }
                }

                @keyframes wine-fade-in {
                    from {
                        opacity: 0;
                        transform: scale(0.96);
                    }
                    to {
                        opacity: 1;
                        transform: scale(1);
                    }
                }
                @keyframes wine-fade-out {
                    from {
                        opacity: 1;
                        transform: scale(1);
                    }
                    to {
                        opacity: 0;
                        transform: scale(0.96);
                    }
                }
                @keyframes wine-in-right {
                    from {
                        opacity: 0;
                        transform: translateX(300%);
                    }
                    to {
                        opacity: 1;
                        transform: translateX(0);
                    }
                }
                @keyframes wine-in-left {
                    from {
                        opacity: 0;
                        transform: translateX(-300%);
                    }
                    to {
                        opacity: 1;
                        transform: translateX(0);
                    }
                }
                @keyframes wine-out-left {
                    from {
                        opacity: 1;
                        transform: translateX(0);
                    }
                    to {
                        opacity: 0;
                        transform: translateX(-300%);
                    }
                }
                @keyframes wine-out-right {
                    from {
                        opacity: 1;
                        transform: translateX(0);
                    }
                    to {
                        opacity: 0;
                        transform: translateX(300%);
                    }
                }
            `}</style>
        </section>
    );
}
