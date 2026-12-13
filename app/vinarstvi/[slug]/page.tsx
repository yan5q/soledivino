import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import Badges from "@/app/components/badges";
import { ButtonLink } from "@/app/components/button";
import Navbar from "@/app/components/navbar";
import WineTiles from "@/app/components/wine-tiles";
import { getProducts, getWineries, wineryBySlug, winesForWinery } from "@/app/lib/content";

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
            <Navbar />

            <main>
                <section className="relative h-[min(52vh,560px)] min-h-[240px] w-full overflow-hidden bg-[#1D1D1D]">
                    <Image src={winery.heroImage} alt="" fill priority className="object-cover" sizes="100vw" />
                </section>

                <section className="mx-auto max-w-3xl px-6 py-16 text-center md:px-12 md:py-20">
                    <h1 className="font-serif text-4xl text-[#1D1D1D] md:text-6xl">{winery.name}</h1>
                    <p className="mt-3 font-sans text-base text-[#1D1D1D]/55 md:text-lg">{location}</p>
                    {winery.winemaker ? (
                        <p className="mt-1 font-sans text-base text-[#1D1D1D]/55">Vinař: {winery.winemaker}</p>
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

                    <p className="mx-auto mt-8 max-w-xl font-sans text-base leading-relaxed text-[#1D1D1D]/80 md:text-lg">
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
                                className="font-sans text-sm text-[#1D1D1D]/60 underline underline-offset-4 hover:text-[#1D1D1D]"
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
                                <Image src={src} alt="" fill className="object-cover" sizes="(max-width: 768px) 50vw, 33vw" />
                            </div>
                        ))}
                    </section>
                ) : null}

                <section className="py-20">
                    <h2 className="mb-10 text-center font-serif text-3xl text-[#1D1D1D] md:text-4xl">Vína od vinařství</h2>

                    {wines.length === 0 ? (
                        <p className="px-6 text-center font-sans text-[#1D1D1D]/60">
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
