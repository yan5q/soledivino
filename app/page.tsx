import Navbar from "./components/navbar";
import Hero from "./components/hero";
import Objevte from "./components/objevte";
import WineCarousel from "./components/wine-carousel";
import Filozofie from "./components/filozofie";
import NasVyber from "./components/nas-vyber";
import { countryWineCounts, getCarousel, getFeatured, getProducts, getSiteImages } from "./lib/content";
import { COUNTRY_ID_TO_ISO2, type CountryId } from "./lib/regions";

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
