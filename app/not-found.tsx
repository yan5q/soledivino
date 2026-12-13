import type { Metadata } from "next";
import Link from "next/link";
import { ButtonLink } from "./components/button";
import Footer from "./components/footer";
import Navbar from "./components/navbar";

export const metadata: Metadata = { title: "Stránka nenalezena" };

export default function NotFound() {
    return (
        <div className="flex min-h-dvh flex-col bg-white">
            <Navbar />
            <main className="flex flex-1 items-center">
                <div className="mx-auto w-full max-w-3xl px-6 section-y md:px-12">
                    <p className="font-sans text-base text-[#632734]">Chyba 404</p>
                    <h1 className="type-h1 mt-3 text-[#1D1D1D]">Tahle láhev už je vypitá</h1>
                    <p className="mt-6 max-w-xl font-sans text-lg leading-relaxed text-[#1D1D1D]/70">
                        Stránka, kterou hledáte, neexistuje nebo se přestěhovala. Víno možná vyprodal ročník, vinařství
                        mohlo změnit adresu.
                    </p>
                    <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-4">
                        <ButtonLink href="/products">Naše vína</ButtonLink>
                        <Link href="/vinarstvi" className="font-sans text-base text-[#1D1D1D] underline decoration-[#1D1D1D]/30 underline-offset-4 transition-colors hover:decoration-[#1D1D1D]">
                            Vinařství
                        </Link>
                        <Link href="/" className="font-sans text-base text-[#1D1D1D] underline decoration-[#1D1D1D]/30 underline-offset-4 transition-colors hover:decoration-[#1D1D1D]">
                            Úvodní stránka
                        </Link>
                    </div>
                </div>
            </main>
            <Footer />
        </div>
    );
}
