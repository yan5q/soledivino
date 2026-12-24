"use client";

import Image, { type ImageProps } from "next/image";
import { useState } from "react";

/** Image that stays hidden until it has really loaded, then plays the `enter` animation class. */
export default function LoadInImage({ enter, className = "", ...props }: Omit<ImageProps, "onLoad"> & { enter: string }) {
    const [loaded, setLoaded] = useState(false);

    return (
        <Image
            {...props}
            alt={props.alt}
            onLoad={() => setLoaded(true)}
            className={`${loaded ? enter : "opacity-0"} ${className}`}
        />
    );
}
