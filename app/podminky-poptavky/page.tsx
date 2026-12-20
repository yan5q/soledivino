import type { Metadata } from "next";
import LegalPageView from "../components/legal-page";
import { getContact, getLegalPages } from "../lib/content";

export const metadata: Metadata = { title: "Podmínky poptávky a dodání", alternates: { canonical: "/podminky-poptavky" } };

export default async function TermsPage() {
    const [pages, contact] = await Promise.all([getLegalPages(), getContact()]);
    return <LegalPageView page={pages.terms} contact={contact} />;
}
