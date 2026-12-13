"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { Button } from "./button";
import ConsentFields from "./consent-fields";
import { trackEvent } from "../lib/analytics";
import { submitContactAction, type ContactFormState } from "../kontakty/actions";

const TOPICS = ["Výběr vína", "Obecný dotaz", "Gastro & spolupráce", "Jiné"];

const fieldClassName =
    "w-full rounded-xl border border-black bg-white px-4 py-3 font-sans text-base text-black outline-none";

const initialState: ContactFormState = {};

function Label({ children }: { children: React.ReactNode }) {
    return <span className="mb-1.5 block font-sans text-sm text-black/70">{children}</span>;
}

export default function ContactForm({ defaultTopic }: { defaultTopic?: string }) {
    const [formKey, setFormKey] = useState(0);
    const [state, formAction, pending] = useActionState(
        async (previous: ContactFormState, formData: FormData) => {
            const result = await submitContactAction(previous, formData);
            if (result.sentAt) {
                trackEvent("Kontaktní formulář odeslán");
                setFormKey((key) => key + 1);
            }
            return result;
        },
        initialState,
    );

    return (
        <form key={formKey} action={formAction} className="space-y-5">
            <div className="absolute -left-[9999px]" aria-hidden>
                <label>
                    Website
                    <input type="text" name="website" tabIndex={-1} autoComplete="off" />
                </label>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
                <label className="block">
                    <Label>Jméno *</Label>
                    <input name="name" required autoComplete="name" className={fieldClassName} />
                </label>
                <label className="block">
                    <Label>E-mail *</Label>
                    <input name="email" type="email" required autoComplete="email" className={fieldClassName} />
                </label>
                <label className="block">
                    <Label>Telefon (volitelné)</Label>
                    <input name="phone" type="tel" autoComplete="tel" className={fieldClassName} />
                </label>
                <label className="block">
                    <Label>Téma dotazu</Label>
                    <select
                        name="topic"
                        defaultValue={defaultTopic && TOPICS.includes(defaultTopic) ? defaultTopic : TOPICS[0]}
                        className={`${fieldClassName} h-[50px]`}
                    >
                        {TOPICS.map((topic) => (
                            <option key={topic} value={topic}>
                                {topic}
                            </option>
                        ))}
                    </select>
                </label>
            </div>

            <label className="block">
                <Label>Zpráva *</Label>
                <textarea name="message" required rows={6} className={`${fieldClassName} resize-y`} />
            </label>

            <p className="font-sans text-sm text-black/55">
                Chcete poptat konkrétní lahve?{" "}
                <Link href="/zadost" className="text-[#632734] underline underline-offset-2">
                    Sestavte si poptávku vín →
                </Link>
            </p>

            <ConsentFields purpose="odpovědi na váš dotaz" />

            {state.error ? (
                <p className="rounded-xl bg-red-50 px-4 py-3 font-sans text-sm text-red-700" role="alert">
                    {state.error}
                </p>
            ) : null}
            {state.success ? (
                <p className="rounded-xl bg-green-50 px-4 py-3 font-sans text-sm text-green-800" role="status">
                    {state.success}
                </p>
            ) : null}

            <Button type="submit" disabled={pending} className="w-full rounded-xl py-4 text-base sm:w-auto">
                {pending ? "Odesílám…" : "Odeslat zprávu"}
            </Button>
        </form>
    );
}
