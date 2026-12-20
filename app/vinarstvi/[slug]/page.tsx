import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import Badges from "@/app/components/badges";
import { ButtonLink } from "@/app/components/button";
import Navbar from "@/app/components/navbar";
import WineTiles from "@/app/components/wine-tiles";
import { getProducts, getWineries, wineryBySlug, winesForWinery } from "@/app/lib/content";
import { excerpt } from "@/app/lib/seo";
import { JsonLd, breadcrumbLd, wineryLd } from "@/app/lib/structured-data";

export const dynamicParams = true;
export const revalidate = 3600;

export async function generateStaticParams() {
    const wineries = await getWineries();
    return wineries.map((winery) => ({ slug: winery.slug }));
}

function displayHost(url: string): string {
    try {
        return new URL(url).host.replace(/^www\./, "");
    } catch {
        return url;
    }
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
    const { slug } = await params;
    const winery = wineryBySlug(await getWineries(), slug);
    if (!winery) return { title: "Vinařství nenalezeno" };
    const description =
        excerpt(winery.description) || `Vinařství ${winery.name}, ${[winery.regione, winery.country].filter(Boolean).join(", ")}.`;
    return {
        title: winery.name,
        description,
        alternates: { canonical: `/vinarstvi/${winery.slug}` },
        openGraph: { title: winery.name, description, url: `/vinarstvi/${winery.slug}` },
    };
}

export default async function WineryDetailPage({
    params,
}: {
    params: Promise<{ slug: string }>;
}) {
    const { slug } = await params;
    const [wineries, products] = await Promise.all([getWineries(), getProducts()]);
    const winery = wineryBySlug(wineries, slug);

    if (!winery) {
        notFound();
    }

    const wines = winesForWinery(winery, products);
    const location = [winery.country, winery.regione, winery.subregion].filter(Boolean).join(" · ");
    const gallery = winery.galleryImages ?? [];

    return (
        <div className="min-h-screen bg-white">
            <JsonLd
                data={[
                    wineryLd(winery),
                    breadcrumbLd([
                        { name: "Domů", path: "/" },
                        { name: "Vinařství", path: "/vinarstvi" },
                        { name: winery.name, path: `/vinarstvi/${winery.slug}` },
                    ]),
                ]}
            />
            <Navbar />

            <main>
                <section className="relative h-[min(52vh,560px)] min-h-[240px] w-full overflow-hidden bg-[#1D1D1D]">
                    <Image src={winery.heroImage} alt={winery.name} fill priority className="object-cover" sizes="100vw" />
                </section>

                <section className="mx-auto max-w-3xl px-6 text-center md:px-12 section-y">
                    <h1 className="type-h1 text-[#1D1D1D]">{winery.name}</h1>
                    <p className="mt-3 font-sans text-base text-[#1D1D1D]/50 md:text-lg">{location}</p>
                    {winery.winemaker ? (
                        <p className="mt-1 font-sans text-base text-[#1D1D1D]/50">Vinař: {winery.winemaker}</p>
                    ) : null}

                    <Badges
                        className="mt-6 justify-center"
                        certifications={winery.certifications}
                        awards={winery.awards}
                        availability={winery.availability}
                    />

                    {winery.philosophy ? (
                        <blockquote className="mx-auto mt-10 max-w-xl font-serif text-2xl leading-snug text-[#632734] italic md:text-3xl">
                            „{winery.philosophy}“
                        </blockquote>
                    ) : null}

                    <p className="mx-auto mt-8 max-w-xl font-sans text-base leading-relaxed text-[#1D1D1D] md:text-lg">
                        {winery.description}
                    </p>

                    <div className="mt-10 flex flex-col items-center gap-4">
                        <ButtonLink href={`/zadost?vinarstvi=${encodeURIComponent(winery.slug)}`} className="rounded-xl">
                            Poptat vína z vinařství
                        </ButtonLink>
                        {winery.website ? (
                            <a
                                href={winery.website}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="font-sans text-sm text-[#1D1D1D]/70 underline underline-offset-4 hover:text-[#1D1D1D]"
                            >
                                {displayHost(winery.website)} ↗
                            </a>
                        ) : null}
                    </div>
                </section>

                {gallery.length > 0 ? (
                    <section aria-label="Galerie" className="grid grid-cols-2 gap-px bg-black md:grid-cols-3">
                        {gallery.slice(0, 6).map((src, index) => (
                            <div key={`${src}-${index}`} className="relative aspect-[4/3] overflow-hidden bg-[#1D1D1D]">
                                <Image src={src} alt={`${winery.name} – fotografie ${index + 1}`} fill className="object-cover" sizes="(max-width: 768px) 50vw, 33vw" />
                            </div>
                        ))}
                    </section>
                ) : null}

                <section className="section-y">
                    <h2 className="type-h3 mb-10 text-center text-[#1D1D1D]">Vína od vinařství</h2>

                    {wines.length === 0 ? (
                        <p className="px-6 text-center font-sans text-[#1D1D1D]/70">
                            Vína tohoto vinařství rádi nabídneme na vyžádání —{" "}
                            <Link href={`/zadost?vinarstvi=${encodeURIComponent(winery.slug)}`} className="underline underline-offset-2">
                                napište nám
                            </Link>
                            .
                        </p>
                    ) : (
                        <div className="mx-auto w-full max-w-7xl px-6 md:px-12">
                            <WineTiles wines={wines} />
                        </div>
                    )}
                </section>
            </main>
        </div>
    );
}
