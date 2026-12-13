import { Resend } from "resend";
import type { InquirySettings } from "./content-types";

export type InquiryLine = {
    /** "Vinařství – Název vína (ročník, formát)" */
    label: string;
    quantity: number;
};

export type InquiryPayload = {
    name: string;
    email: string;
    phone: string;
    note: string;
    adviceNote: string;
    winery: string;
    items: InquiryLine[];
};

export type ContactPayload = {
    name: string;
    email: string;
    phone: string;
    topic: string;
    message: string;
};

function getResendClient(): Resend {
    const apiKey = process.env.RESEND_API_KEY;

    if (!apiKey) {
        throw new Error("RESEND_API_KEY není nastaven.");
    }

    return new Resend(apiKey);
}

function getFromEmail(): string {
    const fromEmail = process.env.RESEND_FROM_EMAIL;

    if (!fromEmail) {
        throw new Error("RESEND_FROM_EMAIL není nastaven.");
    }

    return fromEmail;
}

function bottles(count: number): string {
    if (count === 1) return "1 lahev";
    if (count >= 2 && count <= 4) return `${count} lahve`;
    return `${count} lahví`;
}

export function buildInquiryEmailBody(inquiry: InquiryPayload): string {
    const total = inquiry.items.reduce((sum, item) => sum + item.quantity, 0);
    const winesList =
        inquiry.items.length > 0
            ? inquiry.items.map((item) => `  - ${item.label} – ${item.quantity} ks`).join("\n")
            : "  (žádná — viz poznámka)";

    return [
        "Nová nezávazná poptávka vín z webu Soledivino",
        "",
        `Jméno: ${inquiry.name}`,
        `E-mail: ${inquiry.email}`,
        `Telefon: ${inquiry.phone || "—"}`,
        "Věk 18+: potvrzeno",
        ...(inquiry.winery ? ["", `Poptávka z vinařství: ${inquiry.winery}`] : []),
        "",
        "Vybraná vína:",
        winesList,
        ...(inquiry.items.length > 0 ? [`Celkem: ${bottles(total)}`] : []),
        "",
        "Prosba o radu s výběrem:",
        inquiry.adviceNote || "—",
        "",
        "Poznámka:",
        inquiry.note || "—",
    ].join("\n");
}

function buildContactEmailBody(contact: ContactPayload): string {
    return [
        "Nový dotaz z kontaktního formuláře Soledivino",
        "",
        `Téma: ${contact.topic}`,
        `Jméno: ${contact.name}`,
        `E-mail: ${contact.email}`,
        `Telefon: ${contact.phone || "—"}`,
        "Věk 18+: potvrzeno",
        "",
        "Zpráva:",
        contact.message,
    ].join("\n");
}

async function send({
    to,
    replyTo,
    subject,
    text,
}: {
    to: string;
    replyTo: string;
    subject: string;
    text: string;
}) {
    const resend = getResendClient();
    const { error } = await resend.emails.send({ from: getFromEmail(), to, replyTo, subject, text });
    if (error) {
        throw new Error(error.message);
    }
}

export async function sendInquiryEmail({
    settings,
    inquiry,
}: {
    settings: InquirySettings;
    inquiry: InquiryPayload;
}): Promise<void> {
    await send({
        to: settings.recipientEmail,
        replyTo: inquiry.email,
        subject: inquiry.winery ? `${settings.subject} (${inquiry.winery})` : settings.subject,
        text: buildInquiryEmailBody(inquiry),
    });
}

export async function sendContactEmail({
    settings,
    contact,
}: {
    settings: InquirySettings;
    contact: ContactPayload;
}): Promise<void> {
    await send({
        to: settings.recipientEmail,
        replyTo: contact.email,
        subject: `${settings.contactSubject} — ${contact.topic}`,
        text: buildContactEmailBody(contact),
    });
}

export function buildInquiryConfirmationBody(inquiry: InquiryPayload, responseNote: string): string {
    const lines = inquiry.items.map((item) => `  - ${item.label} – ${item.quantity} ks`);
    const total = inquiry.items.reduce((sum, item) => sum + item.quantity, 0);
    return [
        `Dobrý den${inquiry.name ? `, ${inquiry.name}` : ""},`,
        "",
        "děkujeme za vaši poptávku. Tohle jsme od vás přijali:",
        "",
        ...(lines.length ? [...lines, "", `Celkem: ${bottles(total)}`] : ["  (bez konkrétních vín — poradíme podle vaší poznámky)"]),
        ...(inquiry.winery ? ["", `Vinařství: ${inquiry.winery}`] : []),
        ...(inquiry.adviceNote ? ["", "S čím poradit:", inquiry.adviceNote] : []),
        ...(inquiry.note ? ["", "Poznámka:", inquiry.note] : []),
        "",
        responseNote,
        "Poptávka je nezávazná — cenu a dostupnost potvrdíme v nabídce.",
        "",
        "Na tento e-mail můžete rovnou odpovědět.",
        "",
        "Soledivino",
    ].join("\n");
}

/** Copy for the customer. Reply-to is the shop inbox. */
export async function sendInquiryConfirmation({
    settings,
    inquiry,
    responseNote,
}: {
    settings: InquirySettings;
    inquiry: InquiryPayload;
    responseNote: string;
}): Promise<void> {
    await send({
        to: inquiry.email,
        replyTo: settings.recipientEmail,
        subject: "Vaše poptávka — Soledivino",
        text: buildInquiryConfirmationBody(inquiry, responseNote),
    });
}
