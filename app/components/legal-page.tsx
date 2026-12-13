import Navbar from "./navbar";
import LegalText from "./legal-text";
import type { Contact, LegalPage } from "../lib/content-types";

function formatDate(value: string): string | null {
    const date = new Date(value);
    if (!value || Number.isNaN(date.getTime())) return null;
    return date.toLocaleDateString("cs-CZ", { day: "numeric", month: "long", year: "numeric" });
}

export default function LegalPageView({ page, contact }: { page: LegalPage; contact: Contact }) {
    const updated = formatDate(page.updatedAt);

    return (
        <div className="min-h-screen bg-white">
            <Navbar />
            <main className="mx-auto max-w-3xl px-6 py-16 md:px-12 md:py-20">
                <h1 className="font-serif text-4xl text-black md:text-5xl">{page.title}</h1>
                {updated ? (
                    <p className="mt-3 font-sans text-sm text-black/50">Platné od {updated}</p>
                ) : null}

                <div className="mt-10">
                    <LegalText body={page.body} />
                </div>

                <aside className="mt-14 rounded-xl border border-black/15 px-6 py-5 font-sans text-sm leading-relaxed text-black/70">
                    <p className="font-medium text-black">{contact.name}</p>
                    <p>IČO: {contact.ico}{contact.dic ? ` · DIČ: ${contact.dic}` : ""}</p>
                    <p>Sídlo: {contact.address}</p>
                    {contact.registry ? <p>{contact.registry}</p> : null}
                    <p>
                        <a href={`mailto:${contact.email}`} className="underline underline-offset-4">
                            {contact.email}
                        </a>
                    </p>
                </aside>
            </main>
        </div>
    );
}
