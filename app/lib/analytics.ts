"use client";

type AnalyticsWindow = Window & {
    plausible?: (event: string, options?: { props?: Record<string, string | number> }) => void;
    umami?: { track?: (event: string, data?: Record<string, string | number>) => void };
    gtag?: (...args: unknown[]) => void;
};

/** Fire a custom event on whichever analytics tool is loaded (no-op otherwise). */
export function trackEvent(name: string, props?: Record<string, string | number>) {
    if (typeof window === "undefined") return;
    const w = window as AnalyticsWindow;
    try {
        w.plausible?.(name, props ? { props } : undefined);
        w.umami?.track?.(name, props);
        w.gtag?.("event", name, props ?? {});
    } catch {
        // Analytics must never break the page.
    }
}

export const COOKIE_SETTINGS_EVENT = "soledivino:cookie-settings";

export function openCookieSettings() {
    window.dispatchEvent(new Event(COOKIE_SETTINGS_EVENT));
}
