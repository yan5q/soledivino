import type { Metadata } from "next";
import Navbar from "./components/navbar";
import Hero from "./components/hero";
import Objevte from "./components/objevte";
import WineCarousel from "./components/wine-carousel";
import Filozofie from "./components/filozofie";
import NasVyber from "./components/nas-vyber";
import { countryWineCounts, getCarousel, getFeatured, getProducts, getSiteImages } from "./lib/content";
import { COUNTRY_ID_TO_ISO2, type CountryId } from "./lib/regions";
import { JsonLd, websiteLd } from "./lib/structured-data";

export const metadata: Metadata = {
    title: { absolute: "Sole di Vino — italská a evropská vína od malých vinařů" },
    description:
        "Pečlivě vybraná italská a evropská vína od malých rodinných vinařství. Prohlédněte si vína podle regionu, odrůdy a stylu a pošlete nezávaznou poptávku.",
    alternates: { canonical: "/" },
};

export default async function Home() {
    const [carousel, featured, products, images] = await Promise.all([
        getCarousel(),
        getFeatured(),
        getProducts(),
        getSiteImages(),
    ]);

    const featuredItems = featured.map((item) => ({
        ...item,
        color: products.find((product) => product.slug === item.productSlug)?.color ?? "#8B2D3D",
    }));

    return (
        <div>
            <JsonLd data={websiteLd()} />
            <Navbar />
            <Hero image={images.homeHero} />
            <WineCarousel items={carousel} />
            <Filozofie image={images.philosophy} />
            <Objevte
                highlightedIso2={Object.entries(countryWineCounts(products))
                    .filter(([, count]) => count > 0)
                    .map(([id]) => COUNTRY_ID_TO_ISO2[id as CountryId])}
            />
            <NasVyber items={featuredItems} />
        </div>
    );
}
