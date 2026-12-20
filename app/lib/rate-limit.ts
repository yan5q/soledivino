import { headers } from "next/headers";
import { getRedis } from "./redis";

/**
 * Fixed-window limit per client IP, counted in Redis under "ratelimit:*" keys that expire on their own
 * (they never touch the content:* or inquiries keys). Without Redis (local dev) everything is allowed.
 */
export async function rateLimit(bucket: string, limit: number, windowSeconds: number): Promise<boolean> {
    const redis = getRedis();
    if (!redis) return true;

    const list = await headers();
    const ip = list.get("x-forwarded-for")?.split(",")[0]?.trim() || list.get("x-real-ip") || "unknown";
    const key = `ratelimit:${bucket}:${ip}`;

    try {
        const count = await redis.incr(key);
        if (count === 1) await redis.expire(key, windowSeconds);
        return count <= limit;
    } catch {
        // A Redis hiccup must not block real customers.
        return true;
    }
}

/** Forget a client's count, e.g. after a successful login. */
export async function resetRateLimit(bucket: string): Promise<void> {
    const redis = getRedis();
    if (!redis) return;
    const list = await headers();
    const ip = list.get("x-forwarded-for")?.split(",")[0]?.trim() || list.get("x-real-ip") || "unknown";
    try {
        await redis.del(`ratelimit:${bucket}:${ip}`);
    } catch {
        // Not worth failing a login over.
    }
}
