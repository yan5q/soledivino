import type { Metadata } from "next";
import LegalPageView from "../components/legal-page";
import { getContact, getLegalPages } from "../lib/content";

export const metadata: Metadata = { title: "Zásady zpracování osobních údajů", alternates: { canonical: "/gdpr" } };

export default async function GdprPage() {
    const [pages, contact] = await Promise.all([getLegalPages(), getContact()]);
    return <LegalPageView page={pages.gdpr} contact={contact} />;
}
