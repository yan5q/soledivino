import SiteImagesForm from "@/app/admin/components/site-images-form";
import { getSiteImagesRaw } from "@/app/lib/content";
import { defaultSiteImages } from "@/app/lib/content-migrate";

export default async function AdminSiteImagesPage() {
    const images = await getSiteImagesRaw();

    return (
        <div>
            <h1 className="font-serif text-2xl text-black md:text-4xl">Obrázky webu</h1>
            <p className="mt-2 max-w-2xl font-sans text-black/60">
                Pevné fotky na stránkách webu. Fotky vín a vinařství se mění přímo u nich, fotky carouselu a sekce
                Náš výběr v Domovské stránce.
            </p>
            <div className="mt-8">
                <SiteImagesForm images={images} defaults={defaultSiteImages()} />
            </div>
        </div>
    );
}
