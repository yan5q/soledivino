import Image from "next/image";
import Link from "next/link";
import type { Product } from "../lib/content-types";

/** Grid of linked wine tiles with the colour-fill hover used across the site. */
export default function WineTiles({ wines, subtitle }: { wines: Product[]; subtitle?: (wine: Product) => string | undefined }) {
    const columns =
        wines.length === 1 ? "md:grid-cols-1" : wines.length === 2 ? "md:grid-cols-2" : "md:grid-cols-3";

    return (
        <div className={`grid grid-cols-1 gap-0 ${columns}`}>
            {wines.map((wine) => (
                <Link
                    key={wine.id}
                    href={`/about-wine/${wine.slug}`}
                    className="group relative isolate block h-full w-full overflow-hidden px-4 py-8 text-center"
                >
                    <div
                        className="absolute inset-0 -z-10 hidden origin-top scale-y-0 md:block md:transition-transform md:duration-500 md:ease-[cubic-bezier(0.22,1,0.36,1)] md:group-hover:scale-y-100"
                        style={{ backgroundColor: wine.color }}
                    />
                    <div className="relative mx-auto h-[220px] w-full max-w-[300px] md:h-[280px] md:w-[280px]">
                        <Image src={wine.image} alt={wine.name} fill className="object-contain" sizes="280px" />
                    </div>
                    <h3 className="mt-4 break-words font-serif text-xl leading-[1.05] text-[#1D1D1D] md:text-[24px] md:transition-colors md:duration-500 md:group-hover:text-white">
                        {wine.name}
                    </h3>
                    <p className="mt-1 font-sans text-sm text-[#1D1D1D]/60 md:transition-colors md:duration-500 md:group-hover:text-white/90">
                        {subtitle?.(wine) ?? [wine.vintage, wine.regione].filter(Boolean).join(" · ")}
                    </p>
                    {wine.availability === "on_request" ? (
                        <p className="mt-2 font-sans text-xs tracking-wide text-[#632734] uppercase md:group-hover:text-white">
                            Na vyžádání
                        </p>
                    ) : null}
                </Link>
            ))}
        </div>
    );
}
