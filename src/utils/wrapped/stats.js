import { WRAPPED } from "../../config/wrapped.js";
import { getLevelData, getRank } from "../../database/levels.js";
import {
    getUserActivity2026, getTopChatters, countItems2026, countInvites2026, getBestStreak
} from "../../database/wrapped.js";
import { pickPersona } from "./persona.js";
import { formatHour, formatMonth, formatNumber, plural } from "./format.js";

// 3 besar yapper per server, di-cache bentar biar nggak scan tabel activity tiap /wrapped.
const topCache = new Map();

function topYappers(guildId, now) {
    const hit = topCache.get(guildId);
    if (hit && now - hit.at < WRAPPED.topCacheMs) return hit.ids;
    const ids = getTopChatters(guildId, WRAPPED.topYappers).map(row => row.user_id);
    topCache.set(guildId, { at: now, ids });
    return ids;
}

/** Semua angka Wrapped satu member + persona + isi 6 kotak. */
export function getWrappedStats(member, now = Date.now()) {

    const guild = member.guild;
    const byHour = new Map();
    const byChannel = new Map();
    let chats = 0;

    for (const row of getUserActivity2026(guild.id, member.id)) {
        chats += row.messages;
        byHour.set(row.hour, (byHour.get(row.hour) ?? 0) + row.messages);
        byChannel.set(row.channel_id, (byChannel.get(row.channel_id) ?? 0) + row.messages);
    }

    // Seri → jam paling kecil.
    let peakHour = null;
    for (const [hour, count] of byHour) {
        const best = byHour.get(peakHour) ?? -1;
        if (count > best || (count === best && hour < peakHour)) peakHour = hour;
    }

    // Channel terbanyak yang masih ada di server.
    const topChannel = [...byChannel]
        .sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))
        .map(([id]) => guild.channels.cache.get(id))
        .find(Boolean)?.name ?? null;

    const { level } = getLevelData(member.id, guild.id);
    const bestStreak = getBestStreak(guild.id, member.id);
    const joinedAt = member.joinedAt?.getTime() ?? null;

    const stats = {
        displayName: member.displayName,
        username: member.user.username,
        level,
        rank: getRank(member.id, guild.id),
        chats,
        peakHour,
        topChannel,
        bestStreak,
        joinedAt,
        items: countItems2026(guild.id, member.id),
        invites: countInvites2026(guild.id, member.id),
        isTopYapper: topYappers(guild.id, now).includes(member.id)
    };

    stats.persona = pickPersona(stats);
    stats.tiles = [
        ["LEVEL", formatNumber(level)],
        ["CHATS IN 2026", formatNumber(chats)],
        ["PEAK HOUR", formatHour(peakHour)],
        ["TOP CHANNEL", topChannel ? `#${topChannel}` : "—"],
        ["BEST STREAK", plural(bestStreak, "day")],
        ["MEMBER SINCE", joinedAt === null ? "—" : formatMonth(joinedAt)]
    ];

    return stats;

}
