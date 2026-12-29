"use client";

import { usePathname, useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useRef, type ReactNode } from "react";

type PageTransitionContextValue = {
    navigate: (href: string) => void;
};

const PageTransitionContext = createContext<PageTransitionContextValue | null>(null);

/** The page is frozen while the next one loads, so never hold it longer than this. */
const MAX_HOLD_MS = 1200;

function prefersReducedMotion(): boolean {
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function isAdminPath(pathname: string): boolean {
    return pathname === "/admin" || pathname.startsWith("/admin/");
}

function shouldAnimateNavigation(targetHref: string): boolean {
    const target = new URL(targetHref, window.location.origin);

    if (isAdminPath(target.pathname) || isAdminPath(window.location.pathname)) {
        return false;
    }

    // Query and hash changes stay on the same page.
    return target.pathname !== window.location.pathname;
}

function resolveInternalHref(href: string): string | null {
    if (!href || href.startsWith("#") || href.startsWith("mailto:") || href.startsWith("tel:")) {
        return null;
    }

    try {
        const url = new URL(href, window.location.origin);
        if (url.origin !== window.location.origin) {
            return null;
        }
        return `${url.pathname}${url.search}${url.hash}`;
    } catch {
        return null;
    }
}

/**
 * Crossfades between pages with the View Transitions API: the old page stays on screen until the new one
 * has rendered. Browsers without it, and reduced motion, navigate instantly. Back/forward is not animated.
 */
export function PageTransitionProvider({ children }: { children: ReactNode }) {
    const router = useRouter();
    const pathname = usePathname();
    const finishRef = useRef<(() => void) | null>(null);

    const navigate = useCallback(
        (href: string) => {
            const resolved = resolveInternalHref(href);
            if (
                !resolved ||
                !shouldAnimateNavigation(resolved) ||
                prefersReducedMotion() ||
                !document.startViewTransition ||
                finishRef.current
            ) {
                router.push(resolved ?? href);
                return;
            }

            const transition = document.startViewTransition(
                () =>
                    new Promise<void>((resolve) => {
                        const timer = window.setTimeout(() => finishRef.current?.(), MAX_HOLD_MS);
                        finishRef.current = () => {
                            window.clearTimeout(timer);
                            finishRef.current = null;
                            resolve();
                        };
                        router.push(resolved);
                    }),
            );
            // A skipped transition (e.g. a hidden tab) still navigates; only the animation is lost.
            transition.ready.catch(() => {});
        },
        [router],
    );

    useEffect(() => {
        finishRef.current?.();
    }, [pathname]);

    useEffect(() => {
        const handleClick = (event: MouseEvent) => {
            if (event.defaultPrevented || event.button !== 0) {
                return;
            }

            if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
                return;
            }

            const anchor = (event.target as HTMLElement).closest("a");
            if (!anchor || anchor.target === "_blank" || anchor.hasAttribute("download")) {
                return;
            }

            // This listener runs in the capture phase, before React's onClick. Links that handle a plain
            // click themselves (e.g. catalog tiles opening the side panel) opt out with this attribute.
            if (anchor.hasAttribute("data-no-page-transition")) {
                return;
            }

            const href = anchor.getAttribute("href");
            const resolved = href ? resolveInternalHref(href) : null;
            if (!resolved) {
                return;
            }

            if (!shouldAnimateNavigation(resolved)) {
                return;
            }

            event.preventDefault();
            navigate(resolved);
        };

        document.addEventListener("click", handleClick, true);
        return () => document.removeEventListener("click", handleClick, true);
    }, [navigate]);

    return (
        <PageTransitionContext.Provider value={{ navigate }}>
            {children}
        </PageTransitionContext.Provider>
    );
}

export function usePageTransition(): PageTransitionContextValue {
    const context = useContext(PageTransitionContext);
    if (!context) {
        throw new Error("usePageTransition must be used within PageTransitionProvider");
    }
    return context;
}
