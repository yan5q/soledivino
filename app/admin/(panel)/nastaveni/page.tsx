import SiteSettingsForm from "@/app/admin/components/site-settings-form";
import { getSiteSettingsRaw } from "@/app/lib/content";

export default async function AdminSettingsPage() {
    const settings = await getSiteSettingsRaw();

    return (
        <div>
            <h1 className="font-serif text-2xl text-black md:text-4xl">Nastavení webu</h1>
            <p className="mt-2 font-sans text-black/60">Ověření věku a analytika návštěvnosti.</p>
            <div className="mt-8">
                <SiteSettingsForm settings={settings} />
            </div>
        </div>
    );
}
