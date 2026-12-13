"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { useWineSelection } from "../lib/wine-selection";

const navLinks = [
    { href: "/", label: "O nás" },
    { href: "/products", label: "Naše vína" },
    { href: "/vinarstvi", label: "Vinařství" },
    { href: "/mapa", label: "Mapa" },
    { href: "/kontakty", label: "Kontakt" },
];

/** Inquiry link: outlined like a quiet nav button, live bottle count in the brand gold. */
function InquiryLink({ onClick, className = "" }: { onClick?: () => void; className?: string }) {
    const { totalBottles } = useWineSelection();

    return (
        <Link
            href="/zadost"
            onClick={onClick}
            aria-label={totalBottles > 0 ? `Poptávka, ${totalBottles} lahví ve výběru` : "Poptávka"}
            className={`inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-full border border-white/35 py-1.5 pr-1.5 pl-4 font-sans text-white transition-colors hover:border-white ${
                totalBottles > 0 ? "" : "pr-4"
            } ${className}`}
        >
            Poptávka
            {totalBottles > 0 ? (
                <span className="flex h-6 min-w-6 items-center justify-center rounded-full bg-[#9B7E3E] px-1.5 text-xs leading-none tabular-nums text-white">
                    {totalBottles}
                </span>
            ) : null}
        </Link>
    );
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

    return (
        <nav className="sticky top-0 z-50 bg-black text-white">
            <div className="mx-auto w-full max-w-[1600px] px-5 py-4 sm:px-8 md:px-10 md:py-5 xl:px-14">
                {/* Mobile: logo + hamburger */}
                <div className="flex items-center justify-between md:hidden">
                    <Link href="/" className="flex w-fit items-center" onClick={() => setMenuOpen(false)}>
                        <Image src="/logo.svg" alt="Logo" width={35} height={42} className="h-auto w-auto" />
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

                {/* Desktop: 3-column grid */}
                <div className="hidden items-center justify-between gap-6 md:flex 2xl:grid 2xl:grid-cols-[1fr_auto_1fr] 2xl:gap-10">
                    <Link href="/" className="flex w-fit items-center">
                        <Image src="/logo.svg" alt="Logo" width={35} height={42} className="h-auto w-auto" />
                    </Link>
                    <h1 className="hidden text-center font-serif text-3xl text-white 2xl:block">
                        <Link href="/" className="transition-colors hover:text-white/90">
                            Nostra famiglia
                        </Link>
                    </h1>
                    <div className="flex items-center justify-end gap-5 lg:gap-7">
                        {navLinks.map((link) => (
                            <Link
                                key={link.href}
                                href={link.href}
                                className="whitespace-nowrap font-sans text-sm text-white transition-colors hover:text-white/80 lg:text-base"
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
                className={`overflow-hidden border-t border-white/10 bg-black transition-all duration-300 ease-out md:hidden ${
                    menuOpen ? "max-h-[480px] opacity-100" : "max-h-0 opacity-0"
                }`}
            >
                <div className="mx-auto w-full max-w-[1600px] px-5 py-2 sm:px-8">
                    {navLinks.map((link) => (
                        <Link
                            key={link.href}
                            href={link.href}
                            onClick={() => setMenuOpen(false)}
                            className="block border-b border-white/10 py-4 font-sans text-lg text-white transition-colors last:border-0 hover:text-white/80"
                        >
                            {link.label}
                        </Link>
                    ))}
                </div>
            </div>
        </nav>
    );
}
