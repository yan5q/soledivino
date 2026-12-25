import Image from "next/image";
import Link from "next/link";
import { getContact, getSiteSettings } from "../lib/content";
import { CookieSettingsLink } from "./site-scripts";

const linkClass = "font-sans text-sm text-white transition-opacity hover:opacity-80";

export default async function Footer() {
    const [contact, settings] = await Promise.all([getContact(), getSiteSettings()]);
    const usesCookies = settings.analytics.provider === "ga4" && Boolean(settings.analytics.ga4MeasurementId);

    return (
        <footer className="mt-auto bg-black text-white">
            <div className="mx-auto flex max-w-7xl flex-col gap-8 px-6 py-10">
                <div className="flex flex-col items-start gap-6 sm:flex-row sm:items-center sm:gap-12">
                    <Link href="/" className="flex items-center gap-4">
                        <Image src="/logo.svg" alt="Sole di Vino" height={20} width={20} />
                        <p className="font-serif text-xl text-white">Sole di Vino</p>
                    </Link>
                    <nav aria-label="Patička" className="flex flex-wrap items-center gap-x-6 gap-y-3 sm:gap-x-8">
                        <Link href="/vina" className={linkClass}>
                            Výběr vín
                        </Link>
                        <Link href="/zadost" className={linkClass}>
                            Poptávka
                        </Link>
                        <Link href="/kontakty" className={linkClass}>
                            Kontakt
                        </Link>
                        <Link href="/podminky-poptavky" className={linkClass}>
                            Podmínky poptávky a dodání
                        </Link>
                        <Link href="/gdpr" className={linkClass}>
                            Ochrana osobních údajů
                        </Link>
                        {usesCookies ? <CookieSettingsLink className={`${linkClass} cursor-pointer`} /> : null}
                    </nav>
                </div>

                <div className="grid gap-2 border-t border-white/15 pt-6 font-sans text-xs leading-relaxed text-white/70 md:grid-cols-[1fr_auto] md:gap-8">
                    <p>
                        <span className="text-white">{contact.name}</span>
                        {" · "}IČO {contact.ico}
                        {contact.dic ? ` · DIČ ${contact.dic}` : ""}
                        {" · "}Sídlo: {contact.address}
                        {contact.registry ? (
                            <>
                                <br />
                                {contact.registry}
                            </>
                        ) : null}
                    </p>
                    <p className="md:text-right">
                        Prodej alkoholu pouze osobám starším 18 let.
                        <br />
                        Ceny a dostupnost na vyžádání — katalog je nezávazný.
                    </p>
                </div>
            </div>
        </footer>
    );
}
