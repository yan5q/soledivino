"use client";

import Link from "next/link";
import Script from "next/script";
import { usePathname } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";
import type { SiteSettings } from "../lib/content-types";
import { COOKIE_SETTINGS_EVENT } from "../lib/analytics";

const AGE_KEY = "soledivino-age-verified";
const CONSENT_KEY = "soledivino-cookie-consent";
const STORE_EVENT = "soledivino:local-store";

type Consent = "granted" | "denied" | null;

function subscribe(listener: () => void) {
    window.addEventListener("storage", listener);
    window.addEventListener(STORE_EVENT, listener);
    return () => {
        window.removeEventListener("storage", listener);
        window.removeEventListener(STORE_EVENT, listener);
    };
}

function readKey(key: string): string | null {
    try {
        return window.localStorage.getItem(key);
    } catch {
        return null;
    }
}

function writeKey(key: string, value: string) {
    try {
        window.localStorage.setItem(key, value);
    } catch {
        // Private mode etc. — state just won't persist.
    }
    window.dispatchEvent(new Event(STORE_EVENT));
}

/** undefined on the server / before hydration, so nothing flashes in SSR markup. */
function useStoredValue(key: string): string | null | undefined {
    return useSyncExternalStore(
        subscribe,
        () => readKey(key),
        () => undefined,
    );
}

const AGE_EXEMPT_PREFIXES = ["/admin", "/gdpr", "/podminky-poptavky"];

function AgeGate() {
    const verified = useStoredValue(AGE_KEY);
    const [declined, setDeclined] = useState(false);

    useEffect(() => {
        if (verified !== null) return;
        const previous = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        return () => {
            document.body.style.overflow = previous;
        };
    }, [verified]);

    if (verified !== null) return null;

    return (
        <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="age-gate-title"
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/85 px-6 backdrop-blur-sm"
        >
            <div className="w-full max-w-md rounded-2xl bg-white px-8 py-10 text-center shadow-2xl">
                <p className="font-serif text-lg text-[#632734]">Sole di Vino</p>
                {declined ? (
                    <>
                        <h2 id="age-gate-title" className="mt-4 font-serif text-3xl text-black">
                            Omlouváme se
                        </h2>
                        <p className="mt-4 font-sans text-base leading-relaxed text-black/70">
                            Obsah webu je určen pouze osobám starším 18 let. Alkohol neprodáváme osobám
                            mladším 18 let (zákon č. 65/2017 Sb.).
                        </p>
                        <button
                            type="button"
                            onClick={() => setDeclined(false)}
                            className="mt-8 font-sans text-sm text-black/60 underline underline-offset-4"
                        >
                            Zpět
                        </button>
                    </>
                ) : (
                    <>
                        <h2 id="age-gate-title" className="mt-4 font-serif text-3xl text-black">
                            Je vám 18 a více let?
                        </h2>
                        <p className="mt-4 font-sans text-sm leading-relaxed text-black/60">
                            Web obsahuje informace o alkoholických nápojích a je určen pouze osobám starším 18 let.
                        </p>
                        <div className="mt-8 grid grid-cols-2 gap-3">
                            <button
                                type="button"
                                onClick={() => writeKey(AGE_KEY, new Date().toISOString())}
                                className="rounded-xl bg-black py-3.5 font-sans text-base text-white transition-colors hover:bg-black/85"
                            >
                                Ano, je mi 18+
                            </button>
                            <button
                                type="button"
                                onClick={() => setDeclined(true)}
                                className="rounded-xl border border-black py-3.5 font-sans text-base text-black transition-colors hover:bg-black/5"
                            >
                                Ne
                            </button>
                        </div>
                        <p className="mt-6 font-sans text-xs text-black/45">
                            Vstupem souhlasíte s{" "}
                            <Link href="/podminky-poptavky" className="underline underline-offset-2">
                                podmínkami
                            </Link>{" "}
                            a{" "}
                            <Link href="/gdpr" className="underline underline-offset-2">
                                zásadami ochrany údajů
                            </Link>
                            .
                        </p>
                    </>
                )}
            </div>
        </div>
    );
}

function ConsentBar({ onDecide }: { onDecide: (value: Exclude<Consent, null>) => void }) {
    return (
        <div
            role="dialog"
            aria-label="Nastavení cookies"
            className="fixed inset-x-0 bottom-0 z-[90] border-t border-white/10 bg-black px-5 py-5 text-white sm:px-8"
        >
            <div className="mx-auto flex max-w-5xl flex-col gap-4 md:flex-row md:items-center md:justify-between">
                <p className="font-sans text-sm leading-relaxed text-white/85">
                    Se souhlasem používáme analytické cookies (Google Analytics), abychom zjistili, která vína vás
                    zajímají. Bez souhlasu se nic neměří.{" "}
                    <Link href="/gdpr" className="underline underline-offset-2">
                        Více informací
                    </Link>
                </p>
                <div className="grid shrink-0 grid-cols-2 gap-3">
                    <button
                        type="button"
                        onClick={() => onDecide("denied")}
                        className="rounded-xl border border-white bg-transparent px-6 py-3 font-sans text-sm text-white transition-colors hover:bg-white/10"
                    >
                        Odmítnout
                    </button>
                    <button
                        type="button"
                        onClick={() => onDecide("granted")}
                        className="rounded-xl border border-white bg-white px-6 py-3 font-sans text-sm text-black transition-colors hover:bg-white/85"
                    >
                        Přijmout
                    </button>
                </div>
            </div>
        </div>
    );
}

function GoogleAnalytics({ measurementId }: { measurementId: string }) {
    const consent = useStoredValue(CONSENT_KEY) as Consent | undefined;
    const [reopened, setReopened] = useState(false);

    useEffect(() => {
        const open = () => setReopened(true);
        window.addEventListener(COOKIE_SETTINGS_EVENT, open);
        return () => window.removeEventListener(COOKIE_SETTINGS_EVENT, open);
    }, []);

    const decide = (value: Exclude<Consent, null>) => {
        writeKey(CONSENT_KEY, value);
        setReopened(false);
        if (value === "denied" && consent === "granted") {
            // Withdrawn consent: reload so the already-loaded GA script is gone.
            window.location.reload();
        }
    };

    const showBar = consent !== undefined && (consent === null || reopened);

    return (
        <>
            {consent === "granted" ? (
                <>
                    <Script
                        src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(measurementId)}`}
                        strategy="afterInteractive"
                    />
                    <Script id="ga4-init" strategy="afterInteractive">
                        {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}window.gtag=gtag;gtag('js',new Date());gtag('config',${JSON.stringify(measurementId)},{anonymize_ip:true});`}
                    </Script>
                </>
            ) : null}
            {showBar ? <ConsentBar onDecide={decide} /> : null}
        </>
    );
}

export default function SiteScripts({ settings }: { settings: SiteSettings }) {
    const pathname = usePathname() ?? "/";
    const isAdmin = pathname === "/admin" || pathname.startsWith("/admin/");
    const ageExempt = AGE_EXEMPT_PREFIXES.some(
        (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
    );
    const { analytics } = settings;

    if (isAdmin) return null;

    return (
        <>
            {settings.ageGateEnabled && !ageExempt ? <AgeGate /> : null}

            {analytics.provider === "plausible" && analytics.plausibleDomain ? (
                <Script
                    src={analytics.plausibleScriptSrc}
                    data-domain={analytics.plausibleDomain}
                    strategy="afterInteractive"
                />
            ) : null}

            {analytics.provider === "umami" && analytics.umamiWebsiteId ? (
                <Script
                    src={analytics.umamiScriptSrc}
                    data-website-id={analytics.umamiWebsiteId}
                    strategy="afterInteractive"
                />
            ) : null}

            {analytics.provider === "ga4" && analytics.ga4MeasurementId ? (
                <GoogleAnalytics measurementId={analytics.ga4MeasurementId} />
            ) : null}
        </>
    );
}

export function CookieSettingsLink({ className }: { className?: string }) {
    return (
        <button
            type="button"
            className={className}
            onClick={() => window.dispatchEvent(new Event(COOKIE_SETTINGS_EVENT))}
        >
            Nastavení cookies
        </button>
    );
}
