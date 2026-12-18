import { devRead, devWrite, isDevStorageEnabled } from "./dev-storage";
import type { InquiryPayload } from "./email";
import { getRedis } from "./redis";

/**
 * Submitted inquiries. Stored before the notification e-mail goes out, so a failed
 * e-mail never loses one. Redis hash (id → inquiry): each write touches one field,
 * so concurrent submissions can't overwrite each other.
 */
const KEY = "inquiries";

export type InquiryStatus = "new" | "done";

export type StoredInquiry = InquiryPayload & {
    id: string;
    createdAt: string;
    status: InquiryStatus;
    /** The notification e-mail to the shop failed: only visible here. */
    emailFailed?: boolean;
};

async function readAll(): Promise<Record<string, StoredInquiry>> {
    const redis = getRedis();
    if (redis) {
        return (await redis.hgetall<Record<string, StoredInquiry>>(KEY)) ?? {};
    }
    if (isDevStorageEnabled()) {
        return (await devRead<Record<string, StoredInquiry>>(KEY)) ?? {};
    }
    return {};
}

async function writeOne(inquiry: StoredInquiry): Promise<void> {
    const redis = getRedis();
    if (redis) {
        await redis.hset(KEY, { [inquiry.id]: inquiry });
        return;
    }
    if (isDevStorageEnabled()) {
        const all = await readAll();
        all[inquiry.id] = inquiry;
        await devWrite(KEY, all);
        return;
    }
    throw new Error("Redis není nakonfigurován — poptávku nelze uložit.");
}

export async function listInquiries(): Promise<StoredInquiry[]> {
    const all = await readAll();
    return Object.values(all).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function countNewInquiries(): Promise<number> {
    return (await listInquiries()).filter((inquiry) => inquiry.status === "new").length;
}

export async function createInquiry(payload: InquiryPayload): Promise<StoredInquiry> {
    const inquiry: StoredInquiry = {
        ...payload,
        id: crypto.randomUUID(),
        createdAt: new Date().toISOString(),
        status: "new",
    };
    await writeOne(inquiry);
    return inquiry;
}

export async function updateInquiry(id: string, patch: Partial<Pick<StoredInquiry, "status" | "emailFailed">>) {
    const current = (await readAll())[id];
    if (!current) return;
    await writeOne({ ...current, ...patch });
}

export async function deleteInquiry(id: string): Promise<void> {
    const redis = getRedis();
    if (redis) {
        await redis.hdel(KEY, id);
        return;
    }
    if (isDevStorageEnabled()) {
        const all = await readAll();
        delete all[id];
        await devWrite(KEY, all);
    }
}
