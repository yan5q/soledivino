import type { Contact, Product, Winery } from "./content-types";
import { COUNTRY_LABELS } from "./regions";
import { SITE_NAME, siteUrl } from "./seo";

type Thing = Record<string, unknown>;

/** schema.org JSON-LD. `<` is escaped so content can never close the script tag. */
export function JsonLd({ data }: { data: Thing | Thing[] }) {
    return (
        <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
        />
    );
}

function absolute(path: string): string {
    return new URL(path, siteUrl()).toString();
}

function present<T>(value: T | undefined | null | "" | []): value is T {
    return value !== undefined && value !== null && value !== "" && !(Array.isArray(value) && value.length === 0);
}

/** Drop empty fields so the output carries only what the content actually says. */
function clean(thing: Thing): Thing {
    return Object.fromEntries(Object.entries(thing).filter(([, value]) => present(value)));
}

/** The contact template ships with "+420 000 000 000", "00000000" and "Ulice 123". */
function isPlaceholder(value: string | undefined): boolean {
    if (!value?.trim()) return true;
    const digits = value.replace(/\D/g, "");
    return /Ulice 123/i.test(value) || (digits.length > 0 && /^(420)?0+$/.test(digits));
}

const ORGANIZATION_ID = () => absolute("/#organization");

export function organizationLd(contact: Contact): Thing {
    return clean({
        "@context": "https://schema.org",
        "@type": "Organization",
        "@id": ORGANIZATION_ID(),
        name: SITE_NAME,
        legalName: contact.name,
        url: absolute("/"),
        // The SVG logo is light-on-transparent; the app icon is legible anywhere.
        logo: absolute("/apple-icon.png"),
        email: contact.email || undefined,
        // Leave out the template placeholders rather than publish a fake phone or address.
        telephone: isPlaceholder(contact.phone) ? undefined : contact.phone,
        address: isPlaceholder(contact.address) ? undefined : contact.address,
        vatID: isPlaceholder(contact.dic) ? undefined : contact.dic,
        taxID: isPlaceholder(contact.ico) ? undefined : contact.ico,
    });
}

export function websiteLd(): Thing {
    return {
        "@context": "https://schema.org",
        "@type": "WebSite",
        name: SITE_NAME,
        url: absolute("/"),
        inLanguage: "cs-CZ",
        publisher: { "@id": ORGANIZATION_ID() },
    };
}

export function breadcrumbLd(items: { name: string; path: string }[]): Thing {
    return {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: items.map((item, index) => ({
            "@type": "ListItem",
            position: index + 1,
            name: item.name,
            item: absolute(item.path),
        })),
    };
}

export function wineLd(wine: Product, winery: Winery | undefined): Thing {
    const country = COUNTRY_LABELS[wine.country];
    return clean({
        "@context": "https://schema.org",
        "@type": "Product",
        "@id": absolute(`/vina/${wine.slug}#product`),
        name: [wine.name, wine.vintage].filter(Boolean).join(" "),
        description: wine.description,
        url: absolute(`/vina/${wine.slug}`),
        image: wine.image ? absolute(wine.image) : undefined,
        brand: winery ? { "@type": "Brand", name: winery.name } : undefined,
        manufacturer: winery ? { "@id": absolute(`/vinarstvi/${winery.slug}#winery`) } : undefined,
        category: "Víno",
        countryOfOrigin: country ? { "@type": "Country", name: country } : undefined,
        award: wine.awards,
        additionalProperty: [
            ["Odrůdy", wine.grapes?.join(", ")],
            ["Oblast", [wine.regione, wine.appellation].filter(Boolean).join(", ")],
            ["Ročník", wine.vintage],
            ["Alkohol", wine.alcohol ?? undefined],
            ["Objem", wine.volume],
        ]
            .filter(([, value]) => present(value))
            .map(([name, value]) => ({ "@type": "PropertyValue", name, value })),
    });
}

export function wineryLd(winery: Winery): Thing {
    return clean({
        "@context": "https://schema.org",
        "@type": "Winery",
        "@id": absolute(`/vinarstvi/${winery.slug}#winery`),
        name: winery.name,
        description: winery.description,
        url: absolute(`/vinarstvi/${winery.slug}`),
        image: winery.heroImage ? absolute(winery.heroImage) : undefined,
        logo: winery.logo ? absolute(winery.logo) : undefined,
        sameAs: winery.website ? [winery.website] : undefined,
        award: winery.awards,
        address: clean({
            "@type": "PostalAddress",
            addressCountry: winery.country,
            addressRegion: [winery.regione, winery.subregion].filter(Boolean).join(", "),
        }),
    });
}

/** ItemList for a listing page: tells search engines which detail pages it lists. */
export function itemListLd(name: string, paths: string[]): Thing {
    return {
        "@context": "https://schema.org",
        "@type": "ItemList",
        name,
        numberOfItems: paths.length,
        itemListElement: paths.map((path, index) => ({ "@type": "ListItem", position: index + 1, url: absolute(path) })),
    };
}
