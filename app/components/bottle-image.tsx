"use client";

import Image, { type ImageProps } from "next/image";
import { useState } from "react";

/**
 * Bottle photo that fades in. Until it loads, a soft bottle-shaped
 * silhouette in the wine's colour holds the space instead of a blank.
 */
export default function BottleImage({
    color,
    className = "",
    ...props
}: Omit<ImageProps, "onLoad"> & { color?: string }) {
    const [loaded, setLoaded] = useState(false);

    return (
        <>
            <span
                aria-hidden
                className={`pointer-events-none absolute inset-y-[8%] left-1/2 w-[22%] max-w-[72px] -translate-x-1/2 rounded-t-[40%] rounded-b-md transition-opacity duration-500 ${
                    loaded ? "opacity-0" : "animate-pulse opacity-30"
                }`}
                style={{ backgroundColor: color ?? "#632734" }}
            />
            <Image
                {...props}
                alt={props.alt}
                onLoad={() => setLoaded(true)}
                className={`transition-opacity duration-500 ${loaded ? "opacity-100" : "opacity-0"} ${className}`}
            />
        </>
    );
}
