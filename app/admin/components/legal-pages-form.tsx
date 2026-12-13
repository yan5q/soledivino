"use client";

import { useActionState } from "react";
import { Button } from "@/app/components/button";
import type { LegalPages } from "@/app/lib/content-types";
import { saveLegalPagesAction, type LegalPagesFormState } from "../pravni/actions";
import { Field, FormStatus, Section, inputClassName } from "./form-fields";

const initialState: LegalPagesFormState = {};

const BODY_HINT =
    "Prázdný řádek = nový odstavec. „## Nadpis“ = nadpis sekce, „- položka“ = odrážka. Odkazy pište jako celé URL.";

export default function LegalPagesForm({ pages }: { pages: LegalPages }) {
    const [state, formAction, pending] = useActionState(saveLegalPagesAction, initialState);

    const block = (prefix: "gdpr" | "terms", url: string) => {
        const page = pages[prefix];
        return (
            <Section title={`${page.title} (${url})`}>
                <Field label="Nadpis" required>
                    <input name={`${prefix}Title`} defaultValue={page.title} required className={inputClassName} />
                </Field>
                <Field label="Platné od" hint="Prázdné = dnešní datum při uložení.">
                    <input name={`${prefix}UpdatedAt`} type="date" defaultValue={page.updatedAt} className={inputClassName} />
                </Field>
                <Field label="Text" required hint={BODY_HINT}>
                    <textarea
                        name={`${prefix}Body`}
                        defaultValue={page.body}
                        required
                        rows={18}
                        className={`${inputClassName} resize-y font-mono text-sm`}
                    />
                </Field>
            </Section>
        );
    };

    return (
        <form action={formAction} className="max-w-3xl space-y-8">
            {block("gdpr", "/gdpr")}
            {block("terms", "/podminky-poptavky")}

            <FormStatus error={state.error} success={state.success} />

            <Button type="submit" disabled={pending} className="w-full sm:w-auto">
                {pending ? "Ukládám…" : "Uložit právní stránky"}
            </Button>
        </form>
    );
}
