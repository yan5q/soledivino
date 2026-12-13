"use server";

import { sendContactEmail } from "@/app/lib/email";
import { getInquirySettingsRaw } from "@/app/lib/content";

export type ContactFormState = {
    error?: string;
    success?: string;
    sentAt?: number;
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const TOPICS = new Set(["Výběr vína", "Obecný dotaz", "Gastro & spolupráce", "Jiné"]);

function field(formData: FormData, key: string): string {
    return String(formData.get(key) ?? "").trim().slice(0, 5000);
}

export async function submitContactAction(
    _prevState: ContactFormState,
    formData: FormData,
): Promise<ContactFormState> {
    if (field(formData, "website")) {
        return { error: "Odeslání se nezdařilo." };
    }

    const name = field(formData, "name");
    const email = field(formData, "email");
    const phone = field(formData, "phone");
    const topicRaw = field(formData, "topic");
    const topic = TOPICS.has(topicRaw) ? topicRaw : "Jiné";
    const message = field(formData, "message");

    if (!name) return { error: "Vyplňte prosím jméno." };
    if (!email || !EMAIL_PATTERN.test(email)) return { error: "Vyplňte prosím platný e-mail." };
    if (!message) return { error: "Napište nám prosím zprávu." };
    if (formData.get("ageConfirmed") !== "on") {
        return { error: "Potvrďte prosím, že je vám více než 18 let." };
    }

    const settings = await getInquirySettingsRaw();

    try {
        await sendContactEmail({ settings, contact: { name, email, phone, topic, message } });
        return { success: settings.contactSuccessMessage, sentAt: Date.now() };
    } catch {
        return { error: "Odeslání se nezdařilo. Zkuste to prosím později nebo nám napište e-mail." };
    }
}
