import Link from "next/link";
import { ButtonLink } from "./button";
import { EUROPE_COUNTRIES } from "../lib/regions";

/** Faint line drawing of Europe; countries with wines get a soft fill. Decorative only. */
function MapPreview({ highlighted }: { highlighted: Set<string> }) {
    return (
        <svg
            viewBox={EUROPE_COUNTRIES.viewBox}
            aria-hidden
            className="h-full w-full"
            preserveAspectRatio="xMidYMid meet"
        >
            {EUROPE_COUNTRIES.paths.map((path) => (
                <path
                    key={path.id}
                    d={path.d}
                    fill={highlighted.has(path.id) ? "#FFFFFF" : "rgba(255,255,255,0.16)"}
                    stroke="#A88D47"
                    strokeWidth={0.8}
                    vectorEffect="non-scaling-stroke"
                />
            ))}
        </svg>
    );
}

export default function Objevte({ highlightedIso2 = [] }: { highlightedIso2?: string[] }) {
    return (
        <section className="relative isolate overflow-hidden bg-[#A88D47]">
            <Link
                href="/mapa"
                tabIndex={-1}
                aria-hidden
                className="absolute inset-y-0 right-0 -z-10 hidden w-[58%] md:block"
                style={{
                    maskImage: "linear-gradient(to right, transparent 0%, black 22%)",
                    WebkitMaskImage: "linear-gradient(to right, transparent 0%, black 22%)",
                }}
            >
                <div className="absolute -top-[12%] -right-[8%] -bottom-[18%] left-0">
                    <MapPreview highlighted={new Set(highlightedIso2)} />
                </div>
            </Link>

            <div className="mx-auto flex min-h-[400px] max-w-7xl flex-col items-start justify-center gap-6 px-6 py-20 md:min-h-[480px] md:px-12">
                <h2 className="type-h2 max-w-xl text-white">Objevte vína podle regionu</h2>
                <p className="max-w-md font-sans text-lg leading-relaxed text-white">
                    Prozkoumejte jedinečné lokace vín z našeho výběru na interaktivní mapě Evropy.
                </p>
                <ButtonLink href="/mapa" variant="black" className="mt-2">
                    Otevřít mapu
                </ButtonLink>
            </div>
        </section>
    );
}
