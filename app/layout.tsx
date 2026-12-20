import type { Metadata } from "next";
import { Jost, Literata } from "next/font/google";
import { siteUrl } from "./lib/seo";
import Footer from "./components/footer";
import { PageTransitionProvider } from "./components/page-transition";
import SiteScripts from "./components/site-scripts";
import AddedToast from "./components/added-toast";
import { getContact, getSiteSettings } from "./lib/content";
import { JsonLd, organizationLd } from "./lib/structured-data";
import { WineSelectionProvider } from "./lib/wine-selection";
import "./globals.css";
import "./page-transitions.css";
import "./panel-animations.css";

const jost = Jost({
  variable: "--font-jost",
  subsets: ["latin"],
});

const literata = Literata({
  variable: "--font-literata",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: siteUrl(),
  title: { default: "Sole di Vino", template: "%s — Sole di Vino" },
  description: "Italská a evropská vína s duší slunce — nezávazná poptávka.",
  applicationName: "Sole di Vino",
  openGraph: { siteName: "Sole di Vino", locale: "cs_CZ", type: "website" },
  twitter: { card: "summary_large_image" },
  // Icons come from app/favicon.ico, app/icon.svg and app/apple-icon.png.
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const [settings, contact] = await Promise.all([getSiteSettings(), getContact()]);

  return (
    <html lang="cs">
      <body
        className={`${jost.variable} ${literata.variable} flex min-h-screen flex-col overflow-x-clip antialiased`}
      >
        <WineSelectionProvider>
          <PageTransitionProvider>
            <div className="flex min-h-screen flex-1 flex-col overflow-x-clip">
              {children}
              <Footer />
            </div>
          </PageTransitionProvider>
          <AddedToast />
          <SiteScripts settings={settings} />
        </WineSelectionProvider>
        <JsonLd data={organizationLd(contact)} />
      </body>
    </html>
  );
}
