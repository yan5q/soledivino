import type { Availability } from "../lib/content-types";

type BadgesProps = {
    certifications?: string[];
    awards?: string[];
    availability?: Availability;
    featured?: boolean;
    tone?: "light" | "dark";
    className?: string;
};

function LeafIcon() {
    return (
        <svg viewBox="0 0 24 24" fill="none" aria-hidden className="h-3.5 w-3.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M5 19c8 0 14-6 14-14-8 0-14 6-14 14Z" />
            <path d="M5 19 13 11" />
        </svg>
    );
}

function StarIcon() {
    return (
        <svg viewBox="0 0 24 24" aria-hidden className="h-3.5 w-3.5" fill="currentColor">
            <path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z" />
        </svg>
    );
}

/** Certification / award / availability pills. Renders nothing when empty. */
export default function Badges({
    certifications = [],
    awards = [],
    availability,
    featured,
    tone = "light",
    className,
}: BadgesProps) {
    if (!certifications.length && !awards.length && availability !== "on_request" && !featured) {
        return null;
    }

    const base = "inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-sans text-xs tracking-wide";
    const dark = tone === "dark";

    return (
        <ul className={["flex flex-wrap gap-2", className].filter(Boolean).join(" ")}>
            {availability === "on_request" ? (
                <li className={`${base} ${dark ? "bg-white text-black" : "bg-[#632734] text-white"}`}>Na vyžádání</li>
            ) : null}
            {featured ? (
                <li className={`${base} ${dark ? "border border-white/40 text-white" : "border border-black/20 text-black"}`}>
                    Doporučujeme
                </li>
            ) : null}
            {certifications.map((item) => (
                <li key={`c-${item}`} className={`${base} ${dark ? "bg-white/15 text-white" : "bg-[#E7EFE2] text-[#2F5A2A]"}`}>
                    <LeafIcon />
                    {item}
                </li>
            ))}
            {awards.map((item) => (
                <li key={`a-${item}`} className={`${base} ${dark ? "bg-white/15 text-white" : "bg-[#F4ECD9] text-[#7A5E1E]"}`}>
                    <StarIcon />
                    {item}
                </li>
            ))}
        </ul>
    );
}
