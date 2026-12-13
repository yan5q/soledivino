import Image from "next/image";
import { ButtonLink } from "./button";

export default function Hero({ image }: { image: string }) {
    return (
        <section className="relative w-full">
            <div className="relative aspect-[4096/1600] w-full min-h-[420px] sm:min-h-[520px] lg:min-h-[620px]">
                <Image
                    src={image}
                    alt=""
                    fill
                    priority
                    className="object-cover object-center"
                    sizes="100vw"
                />
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-10 px-6 sm:gap-16 md:gap-20">
                    <h1 className="type-display text-center text-black">
                        Ochutnejte slunce
                        <br />
                        v každém doušku
                    </h1>
                    <div className="flex flex-row flex-wrap items-center justify-center gap-4">
                        <ButtonLink href="/products">Naše vína</ButtonLink>
                        <ButtonLink href="/mapa" variant="gold">
                            Mapa
                        </ButtonLink>
                    </div>
                </div>
            </div>
        </section>
    );
}
