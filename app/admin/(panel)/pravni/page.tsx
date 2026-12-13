import LegalPagesForm from "@/app/admin/components/legal-pages-form";
import { getLegalPagesRaw } from "@/app/lib/content";

export default async function AdminLegalPage() {
    const pages = await getLegalPagesRaw();

    return (
        <div>
            <h1 className="font-serif text-2xl text-black md:text-4xl">Právní stránky</h1>
            <p className="mt-2 font-sans text-black/60">
                Zásady zpracování osobních údajů (/gdpr) a Podmínky poptávky a dodání (/podminky-poptavky).
            </p>
            <div className="mt-8">
                <LegalPagesForm pages={pages} />
            </div>
        </div>
    );
}
