import Link from "next/link";

/** Mandatory 18+ confirmation + GDPR notice, shared by all public forms. */
export default function ConsentFields({ purpose }: { purpose: string }) {
    return (
        <div className="space-y-3">
            <label className="flex cursor-pointer items-start gap-3">
                <input
                    type="checkbox"
                    name="ageConfirmed"
                    required
                    className="mt-1 h-5 w-5 shrink-0 cursor-pointer accent-black"
                />
                <span className="font-sans text-base text-black">
                    Potvrzuji, že jsem starší 18 let. <span className="text-[#C62828]">*</span>
                </span>
            </label>
            <p className="font-sans text-sm leading-relaxed text-black/50">
                Odesláním formuláře berete na vědomí, že vaše údaje zpracujeme za účelem {purpose} podle{" "}
                <Link href="/gdpr" className="underline underline-offset-2 hover:text-black">
                    zásad zpracování osobních údajů
                </Link>
                . Poptávka je nezávazná —{" "}
                <Link href="/podminky-poptavky" className="underline underline-offset-2 hover:text-black">
                    podmínky poptávky a dodání
                </Link>
                .
            </p>
        </div>
    );
}
