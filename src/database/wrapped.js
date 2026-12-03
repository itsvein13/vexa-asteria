import db from "./db.js";
import { wibDayKey } from "./daily.js";
import { WRAPPED } from "../config/wrapped.js";

// Query buat kartu Wrapped. Semua angka dibatasi tahun Wrapped (WIB).

const activityStmt = db.prepare(`
    SELECT hour, channel_id, SUM(messages) AS messages
    FROM activity
    WHERE guild_id = ? AND user_id = ? AND day BETWEEN ? AND ?
    GROUP BY hour, channel_id
`);

const topStmt = db.prepare(`
    SELECT user_id, SUM(messages) AS chats
    FROM activity
    WHERE guild_id = ? AND day BETWEEN ? AND ?
    GROUP BY user_id
    HAVING chats > 0
    ORDER BY chats DESC, user_id ASC
    LIMIT ?
`);

const itemsStmt = db.prepare(`
    SELECT
        (SELECT COUNT(*) FROM inventory
         WHERE guild_id = @guildId AND user_id = @userId AND acquired_at >= @start AND acquired_at < @end)
      + (SELECT COUNT(*) FROM owned_badges
         WHERE guild_id = @guildId AND user_id = @userId AND acquired_at >= @start AND acquired_at < @end)
      AS total
`);

const invitesStmt = db.prepare(`
    SELECT COUNT(*) AS total FROM invite_uses
    WHERE guild_id = ? AND inviter_id = ? AND joined_at >= ? AND joined_at < ? AND left_at IS NULL
`);

const streakStmt = db.prepare("SELECT best_streak FROM daily WHERE user_id = ? AND guild_id = ?");

const lastPostStmt = db.prepare("SELECT last_day FROM wrapped_posts WHERE guild_id = ? AND user_id = ?");

const markStmt = db.prepare(`
    INSERT INTO wrapped_posts (guild_id, user_id, last_day) VALUES (?, ?, ?)
    ON CONFLICT(guild_id, user_id) DO UPDATE SET last_day = excluded.last_day
`);

/** Chat member di tahun Wrapped, dijumlah per jam + channel. */
export function getUserActivity2026(guildId, userId) {
    return activityStmt.all(guildId, userId, WRAPPED.fromDay, WRAPPED.toDay);
}

/** Yang paling banyak chat setahun (seri → user_id). */
export function getTopChatters(guildId, limit) {
    return topStmt.all(guildId, WRAPPED.fromDay, WRAPPED.toDay, limit);
}

/** Item shop + badge yang dibeli di tahun Wrapped. */
export function countItems2026(guildId, userId) {
    return itemsStmt.get({ guildId, userId, start: WRAPPED.startMs, end: WRAPPED.endMs }).total;
}

/** Orang yang diajak join di tahun Wrapped dan masih di server. */
export function countInvites2026(guildId, userId) {
    return invitesStmt.get(guildId, userId, WRAPPED.startMs, WRAPPED.endMs).total;
}

export function getBestStreak(guildId, userId) {
    return streakStmt.get(userId, guildId)?.best_streak ?? 0;
}

/** Hari (wibDayKey) terakhir member nge-post Wrapped, null kalau belum pernah. */
export function getLastPostDay(guildId, userId) {
    return lastPostStmt.get(guildId, userId)?.last_day ?? null;
}

export function markPosted(guildId, userId, now = Date.now()) {
    markStmt.run(guildId, userId, wibDayKey(now));
}
