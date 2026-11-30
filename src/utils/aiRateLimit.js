// Kuota AI per user, dihitung GLOBAL (satu bucket buat semua channel).
// - Total maksimal 10 pesan per 24 jam, di channel mana pun.
// - Dari 10 itu, maksimal 5 boleh di #vexa-ai.
// Jadi pindah channel nggak bisa nambah kuota.
// Owner dan VIP bebas.

import { AI_CONFIG } from "../config/ai.config.js";

const buckets = new Map();

export function isVexaAiChannel(channelId) {
    return String(channelId ?? "") === String(AI_CONFIG.channel.vexaAiChannelId);
}

/**
 * Cek apakah user punya role VIP (bypass kuota). Terima member
 * Discord kalau ada; kalau nggak, cuma userId yang dipakai.
 */
function hasVipRole(userId, member) {

    const vipIds = AI_CONFIG.limits.vipRoleIds ?? [];

    if (vipIds.length === 0) return false;

    const owned = new Set(
        (member?.roles?.cache?.map?.(role => String(role.id)) ?? [])
    );

    return vipIds.some(id => owned.has(String(id)));

}

/** Ambil hit dalam window, buang yang kedaluwarsa. */
function getHits(key, now) {

    const window = AI_CONFIG.limits.windowMs;
    const hits = (buckets.get(key) ?? []).filter(h => now - h.ts < window);

    buckets.set(key, hits);

    return hits;

}

/**
 * Cek + catat kuota user. Satu bucket global per user.
 * Pagu total = otherChannelLimit, pagu #vexa-ai = vexaAiChannelLimit.
 * @returns {{ allowed: boolean, retryAfterMs: number, remaining: number }}
 */
export function checkAiQuota(userId, channelId, member = null) {

    const key = String(userId);

    if (key === String(AI_CONFIG.limits.ownerUserId)) {
        return { allowed: true, retryAfterMs: 0, remaining: Number.MAX_SAFE_INTEGER };
    }

    if (hasVipRole(key, member)) {
        return { allowed: true, retryAfterMs: 0, remaining: Number.MAX_SAFE_INTEGER };
    }

    const now = Date.now();
    const hits = getHits(key, now);

    const totalMax = AI_CONFIG.limits.otherChannelLimit;
    const vexaMax = AI_CONFIG.limits.vexaAiChannelLimit;
    const vexa = isVexaAiChannel(channelId);
    const vexaUsed = hits.filter(h => h.vexa).length;

    const fullTotal = hits.length >= totalMax;
    const fullVexa = vexa && vexaUsed >= vexaMax;

    if (fullTotal || fullVexa) {

        const blocker = fullVexa
            ? hits.find(h => h.vexa)?.ts
            : hits[0]?.ts;

        return {
            allowed: false,
            retryAfterMs: Math.max(AI_CONFIG.limits.windowMs - (now - blocker), 0),
            remaining: 0
        };
    }

    hits.push({ ts: now, vexa });

    return {
        allowed: true,
        retryAfterMs: 0,
        remaining: Math.max(totalMax - hits.length, 0)
    };
}

/** Reset manual (testing). */
export function resetAiQuota(userId) {
    if (userId === undefined) buckets.clear();
    else buckets.delete(String(userId));
}

/**
 * Sisa kuota user di channel tertentu (tanpa mencatat hit baru).
 * @returns {{ remaining: number, limit: number, used: number, totalUsed: number }}
 */
export function getAiQuota(userId, channelId, member = null) {

    const key = String(userId);

    if (key === String(AI_CONFIG.limits.ownerUserId)) {
        return { remaining: Number.MAX_SAFE_INTEGER, limit: Number.MAX_SAFE_INTEGER, used: 0, totalUsed: 0, owner: true };
    }

    if (hasVipRole(key, member)) {
        return { remaining: Number.MAX_SAFE_INTEGER, limit: Number.MAX_SAFE_INTEGER, used: 0, totalUsed: 0, owner: false, vip: true };
    }

    const hits = getHits(key, Date.now());

    const totalMax = AI_CONFIG.limits.otherChannelLimit;
    const vexaMax = AI_CONFIG.limits.vexaAiChannelLimit;
    const vexa = isVexaAiChannel(channelId);
    const vexaUsed = hits.filter(h => h.vexa).length;
    const totalRemaining = Math.max(totalMax - hits.length, 0);
    const vexaRemaining = Math.max(vexaMax - vexaUsed, 0);

    return {
        remaining: vexa ? Math.min(totalRemaining, vexaRemaining) : totalRemaining,
        limit: vexa ? vexaMax : totalMax,
        used: vexa ? vexaUsed : hits.length,
        totalUsed: hits.length,
        owner: false
    };
}
