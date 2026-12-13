"use server";

import { saveContact } from "@/app/lib/content-actions";
import type { Contact, OrderStep } from "@/app/lib/content-types";

export type ContactFormState = {
    error?: string;
    success?: string;
};

const ORDER_STEP_SLOTS = 3;

function text(formData: FormData, key: string): string {
    return String(formData.get(key) ?? "").trim();
}

export async function saveContactAction(
    _prevState: ContactFormState,
    formData: FormData,
): Promise<ContactFormState> {
    const orderSteps: OrderStep[] = [];
    for (let index = 0; index < ORDER_STEP_SLOTS; index += 1) {
        const title = text(formData, `stepTitle${index}`);
        const stepText = text(formData, `stepText${index}`);
        if (title) orderSteps.push({ title, text: stepText });
    }

    const contact: Contact = {
        name: text(formData, "name"),
        email: text(formData, "email"),
        phone: text(formData, "phone"),
        address: text(formData, "address"),
        ico: text(formData, "ico"),
        dic: text(formData, "dic"),
        registry: text(formData, "registry"),
        intro: text(formData, "intro"),
        responseTime: text(formData, "responseTime"),
        orderSteps,
        b2bTitle: text(formData, "b2bTitle"),
        b2bText: text(formData, "b2bText"),
    };

    if (!contact.name || !contact.email || !contact.phone || !contact.address || !contact.ico) {
        return { error: "Vyplňte název, e-mail, telefon, sídlo a IČO." };
    }

    try {
        await saveContact(contact);
        return { success: "Kontaktní údaje byly uloženy." };
    } catch {
        return { error: "Uložení se nezdařilo. Zkontrolujte konfiguraci Redis." };
    }
}
