/**
 * File names understood by the photo import (/admin/fotky), produced by scripts/fotky.py:
 * vino--<slug>.png · vinarstvi--<slug>--dlazdice.jpg · vinarstvi--<slug>--hero.jpg
 */
export type PhotoTarget =
    | { kind: "wine"; slug: string }
    | { kind: "wineryTile"; slug: string }
    | { kind: "wineryHero"; slug: string };

export const PHOTO_KIND_LABELS: Record<PhotoTarget["kind"], string> = {
    wine: "Víno",
    wineryTile: "Vinařství — mřížka",
    wineryHero: "Vinařství — hero",
};

export function photoTargetFromFilename(filename: string): PhotoTarget | null {
    const match = filename
        .toLowerCase()
        .match(/^(?:vino--([a-z0-9-]+?)|vinarstvi--([a-z0-9-]+?)--(dlazdice|hero))\.(?:png|jpe?g|webp)$/);
    if (!match) return null;
    if (match[1]) return { kind: "wine", slug: match[1] };
    return { kind: match[3] === "hero" ? "wineryHero" : "wineryTile", slug: match[2] };
}
