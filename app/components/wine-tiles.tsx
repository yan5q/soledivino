import BottleImage from "./bottle-image";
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
                        className="absolute inset-0 -z-10 hidden origin-top scale-y-0 md:block md:transition-transform md:duration-500 md:ease-soft md:group-hover:scale-y-100"
                        style={{ backgroundColor: wine.color }}
                    />
                    <div className="relative mx-auto h-[220px] w-full max-w-[300px] md:h-[280px] md:w-[280px]">
                        <BottleImage color={wine.color} src={wine.image} alt={wine.name} fill className="object-contain" sizes="280px" />
                    </div>
                    <h3 className="type-h4 mt-4 break-words text-[#1D1D1D] md:transition-colors md:duration-500 md:group-hover:text-white">
                        {wine.name}
                    </h3>
                    <p className="mt-1 font-sans text-sm text-[#1D1D1D]/70 md:transition-colors md:duration-500 md:group-hover:text-white/70">
                        {subtitle?.(wine) ?? [wine.vintage, wine.regione].filter(Boolean).join(" · ")}
                    </p>
                    {wine.availability === "on_request" ? (
                        <p className="mt-1 font-sans text-sm text-[#632734] md:group-hover:text-white">
                            Na vyžádání
                        </p>
                    ) : null}
                </Link>
            ))}
        </div>
    );
}
