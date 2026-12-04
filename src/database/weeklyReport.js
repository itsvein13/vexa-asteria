import db from "./db.js";

// Data laporan mingguan + catatan minggu terakhir yang udah dikirim.

const getWeekStmt = db.prepare("SELECT week_key AS weekKey FROM weekly_report_log WHERE guild_id = ?");
const setWeekStmt = db.prepare(`
    INSERT INTO weekly_report_log (guild_id, week_key, sent_at) VALUES (?, ?, ?)
    ON CONFLICT (guild_id) DO UPDATE SET week_key = excluded.week_key, sent_at = excluded.sent_at
`);
const casesStmt = db.prepare(`
    SELECT type, COUNT(*) AS n FROM mod_cases
    WHERE guild_id = ? AND created_at >= ? AND created_at < ? AND type IN ('warn', 'mute', 'kick', 'ban')
    GROUP BY type
`);
const openTicketsStmt = db.prepare("SELECT COUNT(*) AS n FROM tickets WHERE guild_id = ? AND status = 'open'");
const pendingCreatorsStmt = db.prepare("SELECT COUNT(*) AS n FROM creator_applications WHERE guild_id = ? AND status = 'pending'");
const pendingSuggestionsStmt = db.prepare("SELECT COUNT(*) AS n FROM suggestions WHERE guild_id = ? AND status = 'pending'");
const chatStmt = db.prepare(`
    SELECT channel_id AS channelId, SUM(messages) AS n FROM activity
    WHERE guild_id = ? AND day >= ? AND day < ?
    GROUP BY channel_id ORDER BY n DESC
`);

/** wibDayKey Senin minggu terakhir yang udah diurus, atau null. */
export function getReportWeek(guildId) {
    return getWeekStmt.get(guildId)?.weekKey ?? null;
}

export function setReportWeek(guildId, weekKey, now = Date.now()) {
    setWeekStmt.run(guildId, weekKey, now);
}

/** Warn/mute/kick/ban di rentang [fromMs, toMs). */
export function countModCases(guildId, fromMs, toMs) {
    const counts = { warn: 0, mute: 0, kick: 0, ban: 0 };
    for (const { type, n } of casesStmt.all(guildId, fromMs, toMs)) counts[type] = n;
    return counts;
}

/** Yang masih nunggu keputusan, kondisi sekarang. */
export function countPending(guildId) {
    return {
        tickets: openTicketsStmt.get(guildId).n,
        creators: pendingCreatorsStmt.get(guildId).n,
        suggestions: pendingSuggestionsStmt.get(guildId).n
    };
}

/** Total chat + channel paling rame di rentang dayKey [fromDay, toDay). */
export function chatSummary(guildId, fromDay, toDay) {
    const rows = chatStmt.all(guildId, fromDay, toDay);
    return {
        total: rows.reduce((sum, r) => sum + r.n, 0),
        topChannelId: rows[0]?.channelId ?? null
    };
}
