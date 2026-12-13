"use client";

import { useActionState } from "react";
import { Button } from "@/app/components/button";
import type { Contact } from "@/app/lib/content-types";
import { saveContactAction, type ContactFormState } from "../kontakt/actions";
import { Field, FormStatus, Section, inputClassName } from "./form-fields";

const initialState: ContactFormState = {};
const STEP_SLOTS = 3;

export default function ContactForm({ contact }: { contact: Contact }) {
    const [state, formAction, pending] = useActionState(saveContactAction, initialState);

    return (
        <form action={formAction} className="max-w-2xl space-y-8">
            <Section title="Provozovatel (patička + Kontakt)">
                <Field label="Název firmy / jméno" required>
                    <input name="name" defaultValue={contact.name} required className={inputClassName} />
                </Field>
                <div className="grid gap-6 md:grid-cols-2">
                    <Field label="IČO" required>
                        <input name="ico" defaultValue={contact.ico} required className={inputClassName} />
                    </Field>
                    <Field label="DIČ">
                        <input name="dic" defaultValue={contact.dic} className={inputClassName} />
                    </Field>
                </div>
                <Field label="Sídlo" required>
                    <textarea
                        name="address"
                        defaultValue={contact.address}
                        required
                        rows={2}
                        className={`${inputClassName} resize-y`}
                    />
                </Field>
                <Field label="Zápis v rejstříku" hint="Např. „Zapsáno v OR vedeném Městským soudem v Praze, oddíl C, vložka 12345“.">
                    <input name="registry" defaultValue={contact.registry} className={inputClassName} />
                </Field>
            </Section>

            <Section title="Přímý kontakt">
                <div className="grid gap-6 md:grid-cols-2">
                    <Field label="E-mail" required>
                        <input name="email" type="email" defaultValue={contact.email} required className={inputClassName} />
                    </Field>
                    <Field label="Telefon" required>
                        <input name="phone" defaultValue={contact.phone} required className={inputClassName} />
                    </Field>
                </div>
                <Field label="Úvodní text stránky Kontakt">
                    <textarea name="intro" defaultValue={contact.intro} rows={2} className={`${inputClassName} resize-y`} />
                </Field>
                <Field label="Rychlost odezvy" hint="Např. „Odpovídáme do 24 hodin v pracovní dny.“">
                    <input name="responseTime" defaultValue={contact.responseTime} className={inputClassName} />
                </Field>
            </Section>

            <Section title="Jak probíhá objednávka">
                {Array.from({ length: STEP_SLOTS }, (_, index) => {
                    const step = contact.orderSteps[index];
                    return (
                        <div key={index} className="grid gap-3 rounded-2xl border border-black/10 bg-white p-4">
                            <Field label={`Krok ${index + 1} — nadpis`}>
                                <input name={`stepTitle${index}`} defaultValue={step?.title} className={inputClassName} />
                            </Field>
                            <Field label="Text">
                                <textarea
                                    name={`stepText${index}`}
                                    defaultValue={step?.text}
                                    rows={2}
                                    className={`${inputClassName} resize-y`}
                                />
                            </Field>
                        </div>
                    );
                })}
            </Section>

            <Section title="Gastro / B2B blok">
                <Field label="Nadpis">
                    <input name="b2bTitle" defaultValue={contact.b2bTitle} className={inputClassName} />
                </Field>
                <Field label="Text">
                    <textarea name="b2bText" defaultValue={contact.b2bText} rows={3} className={`${inputClassName} resize-y`} />
                </Field>
            </Section>

            <FormStatus error={state.error} success={state.success} />

            <Button type="submit" disabled={pending} className="w-full sm:w-auto">
                {pending ? "Ukládám…" : "Uložit kontakt"}
            </Button>
        </form>
    );
}
