import type { Metadata } from "next";
import { Jost, Literata } from "next/font/google";
import Footer from "./components/footer";
import { PageTransitionProvider } from "./components/page-transition";
import SiteScripts from "./components/site-scripts";
import { getSiteSettings } from "./lib/content";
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
  title: "Sole di Vino",
  description: "Italská a evropská vína s duší slunce — nezávazná poptávka.",
  icons: {
    icon: "/logo.svg",
    shortcut: "/logo.svg",
    apple: "/logo.svg",
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const settings = await getSiteSettings();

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
          <SiteScripts settings={settings} />
        </WineSelectionProvider>
      </body>
    </html>
  );
}
