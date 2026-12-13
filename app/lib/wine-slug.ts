export function toWineSlug(name: string): string {
    return name
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "");
}

export function findWineBySlug<T extends { name: string; slug?: string }>(
    wines: T[],
    slug: string,
): T | undefined {
    return (
        wines.find((wine) => wine.slug === slug) ??
        wines.find((wine) => toWineSlug(wine.name) === slug)
    );
}

/** Make `base` unique against `taken`, preferring a winery prefix, then a numeric suffix. */
export function uniqueSlug(base: string, taken: Set<string>, prefix?: string): string {
    if (!taken.has(base)) return base;
    if (prefix) {
        const prefixed = `${prefix}-${base}`;
        if (!taken.has(prefixed)) return prefixed;
    }
    let index = 2;
    while (taken.has(`${base}-${index}`)) index += 1;
    return `${base}-${index}`;
}
