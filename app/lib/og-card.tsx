import { ImageResponse } from "next/og";
import { ogImageSource, ogSerifFont, SITE_NAME } from "./seo";

export const OG_SIZE = { width: 1200, height: 630 };

/** Shared share-card: colour panel with the photo on the left, serif title on the right. */
export async function renderOgCard({
    title,
    subtitle,
    image,
    color = "#632734",
    imageFit = "contain",
}: {
    title: string;
    subtitle?: string;
    image?: string;
    color?: string;
    imageFit?: "contain" | "cover";
}) {
    const [src, fonts] = await Promise.all([ogImageSource(image), ogSerifFont()]);
    const serif = fonts.length ? "Literata" : "serif";

    return new ImageResponse(
        (
            <div style={{ display: "flex", width: "100%", height: "100%", background: "#EFEFEF" }}>
                <div
                    style={{
                        display: "flex",
                        width: 420,
                        height: "100%",
                        background: color,
                        alignItems: "center",
                        justifyContent: "center",
                    }}
                >
                    {src ? (
                        // eslint-disable-next-line @next/next/no-img-element -- satori renders plain <img>
                        <img
                            src={src}
                            alt=""
                            style={
                                imageFit === "cover"
                                    ? { width: 420, height: 630, objectFit: "cover" }
                                    : { height: 540, objectFit: "contain" }
                            }
                        />
                    ) : null}
                </div>
                <div
                    style={{
                        display: "flex",
                        flexDirection: "column",
                        justifyContent: "space-between",
                        flex: 1,
                        padding: "72px 72px 64px",
                    }}
                >
                    <div style={{ display: "flex", fontFamily: serif, fontSize: 28, color: "#632734" }}>{SITE_NAME}</div>
                    <div style={{ display: "flex", flexDirection: "column" }}>
                        <div style={{ display: "flex", fontFamily: serif, fontSize: title.length > 28 ? 60 : 76, lineHeight: 1.05, color: "#1D1D1D" }}>
                            {title}
                        </div>
                        {subtitle ? (
                            <div style={{ display: "flex", marginTop: 24, fontSize: 30, color: "rgba(29,29,29,0.7)" }}>{subtitle}</div>
                        ) : null}
                    </div>
                    <div style={{ display: "flex", fontSize: 24, color: "rgba(29,29,29,0.5)" }}>Nezávazná poptávka vín</div>
                </div>
            </div>
        ),
        { ...OG_SIZE, fonts },
    );
}
