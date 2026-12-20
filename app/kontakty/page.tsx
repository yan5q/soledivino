import type { Metadata } from "next";
import Navbar from "@/app/components/navbar";
import ContactForm from "@/app/components/contact-form";
import { getContact } from "@/app/lib/content";

export const metadata: Metadata = {
    title: "Kontakt",
    description: "Kontaktujte Sole di Vino: poradíme s výběrem vína, připravíme nabídku pro gastro a firemní klienty.",
    alternates: { canonical: "/kontakty" },
};

function SectionHeading({ children }: { children: React.ReactNode }) {
    return <h2 className="type-h3 text-black">{children}</h2>;
}

export default async function KontaktyPage({
    searchParams,
}: {
    searchParams: Promise<{ tema?: string }>;
}) {
    const [contact, { tema }] = await Promise.all([getContact(), searchParams]);
    const phoneHref = `tel:${contact.phone.replace(/[^\d+]/g, "")}`;

    return (
        <div className="min-h-screen bg-white">
            <Navbar />

            <main className="mx-auto max-w-5xl px-6 md:px-12 section-y">
                <h1 className="type-h1 text-center text-black">Kontakt</h1>
                {contact.intro ? (
                    <p className="mx-auto mt-6 max-w-xl text-center font-sans text-base leading-relaxed text-black/70">
                        {contact.intro}
                    </p>
                ) : null}

                {/* 1. Direct contact */}
                <section aria-label="Přímý kontakt" className="mt-14 grid gap-px overflow-hidden rounded-xl border border-black bg-black sm:grid-cols-2">
                    <a href={`mailto:${contact.email}`} className="group bg-white px-6 py-8 text-center transition-colors hover:bg-[#632734] md:px-10">
                        <p className="font-sans text-sm text-black/50 group-hover:text-white/70">E-mail</p>
                        <p className="mt-2 break-words font-serif text-2xl text-black group-hover:text-white md:text-3xl">{contact.email}</p>
                    </a>
                    <a href={phoneHref} className="group bg-white px-6 py-8 text-center transition-colors hover:bg-[#632734] md:px-10">
                        <p className="font-sans text-sm text-black/50 group-hover:text-white/70">Telefon</p>
                        <p className="mt-2 font-serif text-2xl text-black group-hover:text-white md:text-3xl">{contact.phone}</p>
                    </a>
                </section>
                {contact.responseTime ? (
                    <p className="mt-4 text-center font-sans text-sm text-black/50">{contact.responseTime}</p>
                ) : null}

                {/* 2. Contact form */}
                <section id="napiste" className="mt-24 grid scroll-mt-28 gap-10 md:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)] md:gap-14">
                    <div>
                        <SectionHeading>Napište nám</SectionHeading>
                        <p className="mt-4 font-sans text-base leading-relaxed text-black/70">
                            Poradíme s výběrem vína k jídlu či k příležitosti, odpovíme na obecný dotaz nebo domluvíme
                            spolupráci.
                        </p>
                    </div>
                    <ContactForm key={tema ?? "default"} defaultTopic={tema} />
                </section>

                {/* 3. Order process */}
                {contact.orderSteps.length > 0 ? (
                    <section className="mt-24">
                        <SectionHeading>Jak probíhá objednávka</SectionHeading>
                        <ol className="mt-8 grid gap-6 md:grid-cols-3">
                            {contact.orderSteps.map((step, index) => (
                                <li key={index} className="rounded-xl border border-black/15 p-6">
                                    <span className="font-serif text-4xl text-[#632734]">{index + 1}</span>
                                    <h3 className="type-h4 mt-3 text-black">{step.title}</h3>
                                    {step.text ? (
                                        <p className="mt-2 font-sans text-base leading-relaxed text-black/70">{step.text}</p>
                                    ) : null}
                                </li>
                            ))}
                        </ol>
                    </section>
                ) : null}

                {/* 4. B2B + billing */}
                <section className="mt-24 grid gap-px overflow-hidden rounded-xl border border-black bg-black md:grid-cols-2">
                    <div className="bg-[#1D1D1D] px-6 py-8 text-white md:px-10">
                        <h2 className="type-h3">{contact.b2bTitle || "Gastro & B2B"}</h2>
                        {contact.b2bText ? (
                            <p className="mt-4 font-sans text-base leading-relaxed text-white">{contact.b2bText}</p>
                        ) : null}
                        <a
                            href="?tema=Gastro%20%26%20spolupr%C3%A1ce#napiste"
                            className="mt-6 inline-block font-sans text-sm text-white underline underline-offset-4 hover:opacity-80"
                        >
                            Napsat ohledně spolupráce →
                        </a>
                    </div>
                    <dl className="space-y-3 bg-white px-6 py-8 font-sans text-base text-black md:px-10">
                        <dt className="sr-only">Provozovatel</dt>
                        <dd className="font-serif text-xl">{contact.name}</dd>
                        <div className="grid grid-cols-[80px_minmax(0,1fr)] gap-2">
                            <dt className="text-black/50">IČO</dt>
                            <dd>{contact.ico}</dd>
                            {contact.dic ? (
                                <>
                                    <dt className="text-black/50">DIČ</dt>
                                    <dd>{contact.dic}</dd>
                                </>
                            ) : null}
                            <dt className="text-black/50">Sídlo</dt>
                            <dd>{contact.address}</dd>
                        </div>
                        {contact.registry ? <dd className="pt-2 text-sm text-black/50">{contact.registry}</dd> : null}
                    </dl>
                </section>
            </main>
        </div>
    );
}
