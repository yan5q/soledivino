import { OG_SIZE, renderOgCard } from "@/app/lib/og-card";

export const size = OG_SIZE;
export const contentType = "image/png";
export const alt = "Sole di Vino — Ochutnejte slunce v každém doušku";

export default async function Image() {
    return renderOgCard({
        title: "Ochutnejte slunce v každém doušku",
        subtitle: "Italská a evropská vína od malých vinařů",
        image: "/hero.png",
        imageFit: "cover",
        color: "#A88D47",
    });
}
