import { readFile } from "node:fs/promises";
import path from "node:path";

export const SITE_NAME = "Sole di Vino";

/** Absolute site origin for canonical/OG URLs. */
export function siteUrl(): URL {
    const explicit = process.env.NEXT_PUBLIC_SITE_URL?.trim();
    const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
    // Accept a bare domain ("soledivino.cz"): new URL() throws without a protocol and breaks the build.
    if (explicit) return new URL(/^https?:\/\//i.test(explicit) ? explicit : `https://${explicit}`);
    if (vercel) return new URL(`https://${vercel}`);
    return new URL("http://localhost:3000");
}

/** First sentence-ish chunk of a text, at most `max` chars, for meta descriptions. */
export function excerpt(text: string | undefined, max = 160): string {
    const clean = (text ?? "").replace(/\s+/g, " ").trim();
    if (clean.length <= max) return clean;
    const cut = clean.slice(0, max - 1);
    return `${cut.slice(0, cut.lastIndexOf(" ")).replace(/[,;:—–-]$/, "")}…`;
}

/** Image as something satori can draw: local /public files become data URIs. */
export async function ogImageSource(src: string | undefined): Promise<string | null> {
    if (!src) return null;
    if (/^https?:\/\//.test(src)) return /\.(png|jpe?g)(\?|$)/i.test(src) ? src : null;
    if (!src.startsWith("/") || !/\.(png|jpe?g)$/i.test(src)) return null;
    try {
        const bytes = await readFile(path.join(process.cwd(), "public", src));
        const mime = src.toLowerCase().endsWith(".png") ? "image/png" : "image/jpeg";
        return `data:${mime};base64,${bytes.toString("base64")}`;
    } catch {
        return null;
    }
}

/** Literata for OG images; falls back to the default font if offline. */
export async function ogSerifFont(): Promise<{ name: string; data: ArrayBuffer; weight: 400; style: "normal" }[]> {
    try {
        const css = await fetch("https://fonts.googleapis.com/css2?family=Literata:wght@400&text=" + encodeURIComponent("AÁBCČDĎEÉĚFGHIÍJKLMNŇOÓPQRŘSŠTŤUÚŮVWXYÝZŽaábcčdďeéěfghiíjklmnňoópqrřsštťuúůvwxyýzž0123456789 ·,.–-'’&"), {
            headers: { "User-Agent": "Mozilla/5.0 (Macintosh) AppleWebKit/537.36 Safari/537.36" },
        }).then((response) => response.text());
        const url = css.match(/src: url\((.+?)\) format/)?.[1];
        if (!url) return [];
        const data = await fetch(url).then((response) => response.arrayBuffer());
        return [{ name: "Literata", data, weight: 400, style: "normal" }];
    } catch {
        return [];
    }
}
