"use server";

import { sendInquiryConfirmation, sendInquiryEmail, type InquiryLine } from "@/app/lib/email";
import {
    getContactRaw,
    getInquirySettingsRaw,
    getProductsRaw,
    getWineriesRaw,
    wineryForWine,
} from "@/app/lib/content";
import { bottleFormatsOf } from "@/app/lib/content-types";
import { createInquiry, updateInquiry } from "@/app/lib/inquiries";
import { findWineBySlug } from "@/app/lib/wine-slug";
import { rateLimit } from "@/app/lib/rate-limit";

export type InquiryFormState = {
    error?: string;
    success?: string;
    /** Increments on each successful send so the client can reset once. */
    sentAt?: number;
    /** What was sent, for the confirmation screen. */
    summary?: {
        name: string;
        email: string;
        items: InquiryLine[];
        responseTime: string;
    };
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_LINES = 100;
const MAX_QUANTITY = 999;
const MAX_TEXT = 5000;

type RawLine = { slug: string; name: string; format: string; quantity: number };

function parseLines(raw: string): RawLine[] {
    try {
        const parsed = JSON.parse(raw || "[]") as unknown;
        if (!Array.isArray(parsed)) return [];
        return parsed
            .slice(0, MAX_LINES)
            .map((item) => {
                const record = (item && typeof item === "object" ? item : {}) as Record<string, unknown>;
                return {
                    slug: typeof record.slug === "string" ? record.slug : "",
                    name: typeof record.name === "string" ? record.name.slice(0, 200) : "",
                    format: typeof record.format === "string" ? record.format.slice(0, 40) : "",
                    quantity:
                        typeof record.quantity === "number" && Number.isFinite(record.quantity)
                            ? Math.min(MAX_QUANTITY, Math.max(0, Math.round(record.quantity)))
                            : 0,
                };
            })
            .filter((line) => line.slug && line.quantity > 0);
    } catch {
        return [];
    }
}

function field(formData: FormData, key: string): string {
    return String(formData.get(key) ?? "").trim().slice(0, MAX_TEXT);
}

export async function submitInquiryAction(
    _prevState: InquiryFormState,
    formData: FormData,
): Promise<InquiryFormState> {
    const settings = await getInquirySettingsRaw();

    if (!settings.enabled) {
        return { error: settings.disabledMessage };
    }

    if (field(formData, "website")) {
        return { error: "Odeslání se nezdařilo." };
    }

    if (!(await rateLimit("inquiry", 5, 10 * 60))) {
        return { error: "Odeslali jste příliš mnoho zpráv za krátkou dobu. Zkuste to prosím za chvíli, nebo nám napište e-mail." };
    }

    const name = field(formData, "name");
    const email = field(formData, "email");
    const phone = field(formData, "phone");
    const note = field(formData, "note");
    const adviceNote = field(formData, "adviceNote");
    const winerySlug = field(formData, "winery");

    if (!name) {
        return { error: "Vyplňte prosím jméno." };
    }

    if (!email || !EMAIL_PATTERN.test(email)) {
        return { error: "Vyplňte prosím platný e-mail." };
    }

    if (formData.get("ageConfirmed") !== "on") {
        return { error: "Potvrďte prosím, že je vám více než 18 let." };
    }

    const [products, wineries] = await Promise.all([getProductsRaw(), getWineriesRaw()]);
    const lines = parseLines(field(formData, "wines"));

    // Resolve against the catalog so the e-mail carries trusted names, vintages and formats.
    const items: InquiryLine[] = lines.map((line) => {
        const wine = findWineBySlug(products, line.slug);
        if (!wine) {
            return { label: `${line.name || line.slug} (${line.format || "0,75 l"})`, quantity: line.quantity };
        }
        const formats = bottleFormatsOf(wine);
        const format = formats.includes(line.format) ? line.format : formats[0];
        const winery = wineryForWine(wine, wineries);
        const details = [wine.vintage, format].filter(Boolean).join(", ");
        return {
            label: `${winery ? `${winery.name} – ` : ""}${wine.name} (${details})`,
            quantity: line.quantity,
        };
    });

    const winery = winerySlug ? wineries.find((item) => item.slug === winerySlug)?.name ?? "" : "";

    if (items.length === 0 && !adviceNote && !note && !winery) {
        return {
            error: "Vyberte prosím alespoň jedno víno, nebo nám napište, s čím poradit.",
        };
    }

    const inquiry = { name, email, phone, note, adviceNote, winery, items };

    // Save first: the admin list is the source of truth, the e-mail is only a notification.
    const stored = await createInquiry(inquiry).catch((error) => {
        console.error("Saving inquiry failed", error);
        return null;
    });

    try {
        try {
            await sendInquiryEmail({ settings, inquiry });
        } catch (error) {
            console.error("Inquiry notification e-mail failed", error);
            // Neither saved nor e-mailed: tell the visitor it failed.
            if (!stored) throw error;
            await updateInquiry(stored.id, { emailFailed: true }).catch(() => {});
        }

        const contact = await getContactRaw();
        const responseTime = contact.responseTime || "Ozveme se vám co nejdříve.";
        // Best effort: the shop already has the inquiry, a failed copy must not show an error.
        await sendInquiryConfirmation({ settings, inquiry, responseNote: responseTime }).catch((error) => {
            console.error("Inquiry confirmation e-mail failed", error);
        });

        return {
            success: settings.successMessage,
            sentAt: Date.now(),
            summary: { name, email, items, responseTime },
        };
    } catch {
        return { error: "Odeslání se nezdařilo. Zkuste to prosím později." };
    }
}
