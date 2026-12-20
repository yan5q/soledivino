"use server";

import { redirect } from "next/navigation";
import { checkAdminCredentials, createSession } from "@/app/lib/auth";
import { rateLimit, resetRateLimit } from "@/app/lib/rate-limit";

export type LoginState = {
    error?: string;
};

export async function loginAction(
    _prevState: LoginState,
    formData: FormData,
): Promise<LoginState> {
    const username = String(formData.get("username") ?? "").trim();
    const password = String(formData.get("password") ?? "");
    const from = String(formData.get("from") ?? "/admin");

    if (!username || !password) {
        return { error: "Vyplňte uživatelské jméno i heslo." };
    }

    // Counts every attempt, so guessing stops after 10 tries per 15 minutes from one address.
    if (!(await rateLimit("admin-login", 10, 15 * 60))) {
        return { error: "Příliš mnoho pokusů o přihlášení. Zkuste to prosím za 15 minut." };
    }

    if (!(await checkAdminCredentials(username, password))) {
        return { error: "Nesprávné přihlašovací údaje." };
    }

    await resetRateLimit("admin-login");
    await createSession();
    redirect(from.startsWith("/admin") ? from : "/admin");
}
