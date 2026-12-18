import { ALL_EXPORT_KEY, EXPORTS, exportHref, type ExportKey } from "@/app/lib/export";
import Link from "next/link";
import { countNewInquiries } from "@/app/lib/inquiries";

export const dynamic = "force-dynamic";

const sections = [
    {
        href: "/admin/vina",
        title: "Vína",
        description: "Správa katalogu vín — přidávání, úpravy a mazání produktů.",
    },
    {
        href: "/admin/vinarstvi",
        title: "Vinařství",
        description: "Stránky vinařů — mřížka, texty, fotky a přiřazená vína.",
    },
    {
        href: "/admin/domovska-stranka",
        title: "Domovská stránka",
        description: "Carousel a sekce Náš výběr na úvodní stránce.",
    },
    {
        href: "/admin/obrazky",
        title: "Obrázky webu",
        description: "Úvodní fotka, sekce Filozofie, pozadí detailu vína a výchozí obrázky.",
    },
    {
        href: "/admin/kontakt",
        title: "Kontakt",
        description: "Údaje provozovatele, stránka Kontakt, postup objednávky a B2B blok.",
    },
    {
        href: "/admin/poptavka",
        title: "Nastavení poptávky",
        description: "Nastavení formuláře poptávky vín, kontaktního formuláře a doručení e-mailů.",
    },
    {
        href: "/admin/pravni",
        title: "Právní stránky",
        description: "Texty GDPR a Podmínek poptávky a dodání.",
    },
    {
        href: "/admin/nastaveni",
        title: "Nastavení webu",
        description: "Ověření věku 18+ a analytika (Plausible / Umami / GA4 s cookie lištou).",
    },
];

export default async function AdminDashboardPage() {
    const newInquiries = await countNewInquiries().catch(() => 0);

    return (
        <div>
            <h1 className="font-serif text-2xl text-black md:text-4xl">Přehled</h1>
            <p className="mt-2 max-w-2xl font-sans text-black/60">
                Vítejte v administraci. Vyberte sekci, kterou chcete upravit.
            </p>

            <Link
                href="/admin/poptavky"
                className={`mt-10 flex flex-wrap items-center justify-between gap-4 rounded-2xl border p-6 transition-shadow hover:shadow-md ${
                    newInquiries > 0 ? "border-[#632734]/40 bg-white" : "border-black/10 bg-white"
                }`}
            >
                <div>
                    <h2 className="font-serif text-2xl text-black">Poptávky</h2>
                    <p className="mt-2 font-sans text-sm text-black/60">
                        {newInquiries > 0
                            ? `${newInquiries} ${newInquiries === 1 ? "nová poptávka čeká" : newInquiries <= 4 ? "nové poptávky čekají" : "nových poptávek čeká"} na vyřízení.`
                            : "Žádné nevyřízené poptávky."}
                    </p>
                </div>
                <span className="font-sans text-sm text-black underline-offset-2">Otevřít →</span>
            </Link>

            <div className="mt-5 grid gap-5 md:grid-cols-2">
                {sections.map((section) => (
                    <Link
                        key={section.href}
                        href={section.href}
                        className="rounded-2xl border border-black/10 bg-white p-6 transition-shadow hover:shadow-md"
                    >
                        <h2 className="font-serif text-2xl text-black">{section.title}</h2>
                        <p className="mt-2 font-sans text-sm leading-relaxed text-black/60">
                            {section.description}
                        </p>
                    </Link>
                ))}
            </div>

            <section className="mt-12 rounded-2xl border border-black/10 bg-white p-6">
                <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                        <h2 className="font-serif text-2xl text-black">Export dat</h2>
                        <p className="mt-2 max-w-xl font-sans text-sm leading-relaxed text-black/60">
                            Stáhněte obsah webu jako JSON — pro zálohu nebo další úpravy. Export vín
                            a vinařství jde nahrát zpět přes Import.
                        </p>
                    </div>
                    <a
                        href={exportHref(ALL_EXPORT_KEY)}
                        download
                        className="inline-flex items-center justify-center rounded-2xl bg-black px-6 py-3 font-sans text-sm text-white transition-colors hover:bg-black/85"
                    >
                        Exportovat vše
                    </a>
                </div>
                <div className="mt-6 flex flex-wrap gap-2">
                    {(Object.keys(EXPORTS) as ExportKey[]).map((key) => (
                        <a
                            key={key}
                            href={exportHref(key)}
                            download
                            className="rounded-xl border border-black/15 px-4 py-2 font-sans text-sm text-black transition-colors hover:bg-black/5"
                        >
                            {EXPORTS[key].label}
                        </a>
                    ))}
                </div>
            </section>
        </div>
    );
}
