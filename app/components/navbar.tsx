"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useWineSelection } from "../lib/wine-selection";

const navLinks = [
    { href: "/", label: "O nás" },
    { href: "/vina", label: "Výběr vín" },
    { href: "/vinarstvi", label: "Vinařství" },
    { href: "/mapa", label: "Mapa" },
    { href: "/kontakty", label: "Kontakt" },
];

/** Inquiry link: the one solid element in the nav. The underline breaks around the descender of the "p". */
function InquiryLink({ onClick, className = "" }: { onClick?: () => void; className?: string }) {
    const { totalBottles } = useWineSelection();

    return (
        <Link
            href="/zadost"
            onClick={onClick}
            aria-label={totalBottles > 0 ? `Poptávka, ${totalBottles} lahví ve výběru` : "Poptávka"}
            className={`group inline-flex shrink-0 items-baseline whitespace-nowrap font-sans text-white ${className}`}
        >
            <span className="rounded-[10px] bg-white px-4 py-2 text-black underline decoration-1 underline-offset-2 transition-colors [text-decoration-skip-ink:auto] group-hover:bg-[#9B7E3E] group-hover:text-white">
                Poptávka
            </span>
            {totalBottles > 0 ? (
                // On desktop the count takes no width and hangs into the page margin: adding a wine must not shift the nav.
                <span className="ml-1.5 text-[0.85em] tabular-nums opacity-60 md:-mr-1.5 md:w-0">
                    {/* Re-keyed on change so the bump animation replays. */}
                    <span key={totalBottles} className="count-bump inline-block">
                        {totalBottles}
                    </span>
                </span>
            ) : null}
        </Link>
    );
}

/** Show the centred title only when it really clears the logo and the links. */
function useTitleFits() {
    const rowRef = useRef<HTMLDivElement>(null);
    const logoRef = useRef<HTMLAnchorElement>(null);
    const titleRef = useRef<HTMLParagraphElement>(null);
    const linksRef = useRef<HTMLDivElement>(null);
    const [fits, setFits] = useState(false);

    useEffect(() => {
        const row = rowRef.current;
        if (!row) return;
        const GAP = 40;
        const measure = () => {
            const logo = logoRef.current?.getBoundingClientRect();
            const title = titleRef.current?.getBoundingClientRect();
            const links = linksRef.current?.getBoundingClientRect();
            if (!logo || !title || !links || row.offsetParent === null) return;
            setFits(title.left - GAP >= logo.right && title.right + GAP <= links.left);
        };
        const observer = new ResizeObserver(measure);
        observer.observe(row);
        if (linksRef.current) observer.observe(linksRef.current);
        void document.fonts?.ready.then(measure);
        return () => observer.disconnect();
    }, []);

    return { rowRef, logoRef, titleRef, linksRef, fits };
}

function MenuIcon({ open }: { open: boolean }) {
    if (open) {
        return (
            <svg viewBox="0 0 24 24" fill="none" aria-hidden className="h-6 w-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <path d="M6 6l12 12M18 6 6 18" />
            </svg>
        );
    }

    return (
        <svg viewBox="0 0 24 24" fill="none" aria-hidden className="h-6 w-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d="M4 7h16M4 12h16M4 17h16" />
        </svg>
    );
}

export default function Navbar() {
    const [menuOpen, setMenuOpen] = useState(false);
    const { rowRef, logoRef, titleRef, linksRef, fits } = useTitleFits();

    return (
        <nav className="sticky top-0 z-50 bg-black text-white">
            <div className="mx-auto w-full max-w-[1600px] px-5 py-4 sm:px-8 md:px-10 md:py-5 xl:px-14">
                {/* Mobile: logo + hamburger */}
                <div className="flex items-center justify-between md:hidden">
                    <Link href="/" className="flex w-fit items-center" onClick={() => setMenuOpen(false)}>
                        <Image src="/logo.svg" alt="Sole di Vino" width={35} height={42} className="h-auto w-auto" />
                    </Link>
                    <div className="flex items-center gap-2">
                    <InquiryLink className="text-sm" onClick={() => setMenuOpen(false)} />
                    <button
                        type="button"
                        onClick={() => setMenuOpen((open) => !open)}
                        className="flex h-11 w-11 items-center justify-center rounded-xl text-white transition-colors hover:bg-white/10"
                        aria-expanded={menuOpen}
                        aria-label={menuOpen ? "Zavřít menu" : "Otevřít menu"}
                    >
                        <MenuIcon open={menuOpen} />
                    </button>
                    </div>
                </div>

                {/* Desktop: logo · centred title (only when it fits) · links */}
                <div ref={rowRef} className="relative hidden items-center justify-between gap-6 md:flex">
                    <Link ref={logoRef} href="/" className="flex w-fit items-center">
                        <Image src="/logo.svg" alt="Sole di Vino" width={35} height={42} className="h-auto w-auto" />
                    </Link>
                    {/* Not a heading: every page has its own <h1>. */}
                    <p
                        ref={titleRef}
                        aria-hidden={!fits}
                        className={`absolute left-1/2 -translate-x-1/2 whitespace-nowrap font-serif text-2xl text-white transition-opacity duration-200 xl:text-3xl ${
                            fits ? "opacity-100" : "pointer-events-none invisible opacity-0"
                        }`}
                    >
                        <Link href="/" tabIndex={fits ? undefined : -1} className="transition-colors hover:text-white/70">
                            Nostra famiglia
                        </Link>
                    </p>
                    <div ref={linksRef} className="flex items-center justify-end gap-5 lg:gap-7">
                        {navLinks.map((link) => (
                            <Link
                                key={link.href}
                                href={link.href}
                                className="whitespace-nowrap font-sans text-sm text-white transition-colors hover:text-white/70 lg:text-base"
                            >
                                {link.label}
                            </Link>
                        ))}
                        <InquiryLink className="ml-1 text-sm lg:text-base" />
                    </div>
                </div>
            </div>

            {/* Mobile dropdown */}
            <div
                className={`overflow-hidden border-t border-white/10 bg-black transition-all duration-500 md:hidden ${
                    menuOpen ? "max-h-[480px] opacity-100" : "max-h-0 opacity-0"
                }`}
            >
                <div className="mx-auto w-full max-w-[1600px] px-5 py-2 sm:px-8">
                    {navLinks.map((link) => (
                        <Link
                            key={link.href}
                            href={link.href}
                            onClick={() => setMenuOpen(false)}
                            className="block border-b border-white/10 py-4 font-sans text-lg text-white transition-colors last:border-0 hover:text-white/70"
                        >
                            {link.label}
                        </Link>
                    ))}
                </div>
            </div>
        </nav>
    );
}
