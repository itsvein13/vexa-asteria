import db from "./db.js";
import { wibDayKey } from "./daily.js";

// Member baru (buat DM pengingat 24 jam) + hitungan harian server
// buat laporan mingguan.

const joinStmt = db.prepare(`
    INSERT INTO onboarding (guild_id, user_id, joined_at) VALUES (?, ?, ?)
    ON CONFLICT (guild_id, user_id) DO UPDATE SET
        joined_at = excluded.joined_at, reminded_at = NULL, verified_at = NULL
`);
const verifiedStmt = db.prepare(`
    INSERT INTO onboarding (guild_id, user_id, joined_at, verified_at) VALUES (?, ?, 0, ?)
    ON CONFLICT (guild_id, user_id) DO UPDATE SET verified_at = excluded.verified_at
`);
const remindedStmt = db.prepare(
    "UPDATE onboarding SET reminded_at = ? WHERE guild_id = ? AND user_id = ?"
);
const dueStmt = db.prepare(`
    SELECT user_id AS userId, joined_at AS joinedAt FROM onboarding
    WHERE guild_id = ? AND joined_at > 0 AND joined_at <= ?
      AND reminded_at IS NULL AND verified_at IS NULL
    ORDER BY joined_at
`);

/** Member baru join. Join ulang → mulai dari awal lagi. */
export function recordOnboardingJoin(guildId, userId, now = Date.now()) {
    joinStmt.run(guildId, userId, now);
}

/** Member verify (atau ketauan udah verify). Member lama juga dapet baris. */
export function markOnboardingVerified(guildId, userId, now = Date.now()) {
    verifiedStmt.run(guildId, userId, now);
}

/** Pengingat udah diurus (kekirim, gagal, atau member udah pergi). */
export function markReminded(guildId, userId, now = Date.now()) {
    remindedStmt.run(now, guildId, userId);
}

/** Member yang join sebelum `now - afterMs` dan belum diingetin/verify. */
export function dueReminders(guildId, now, afterMs) {
    return dueStmt.all(guildId, now - afterMs);
}

// Kolom ditulis langsung ke SQL, jadi wajib lewat whitelist.
const DAILY_FIELDS = new Set(["joins", "leaves", "verifies", "raid_kicks", "spam_bans"]);
const bumpStmts = new Map([...DAILY_FIELDS].map(field => [field, db.prepare(`
    INSERT INTO server_daily (guild_id, day, ${field}) VALUES (?, ?, 1)
    ON CONFLICT (guild_id, day) DO UPDATE SET ${field} = ${field} + 1
`)]));
const sumStmt = db.prepare(`
    SELECT COALESCE(SUM(joins), 0) AS joins, COALESCE(SUM(leaves), 0) AS leaves,
           COALESCE(SUM(verifies), 0) AS verifies, COALESCE(SUM(raid_kicks), 0) AS raidKicks,
           COALESCE(SUM(spam_bans), 0) AS spamBans
    FROM server_daily WHERE guild_id = ? AND day >= ? AND day < ?
`);

/** Tambah 1 ke hitungan hari ini (WIB). */
export function bumpDaily(guildId, field, now = Date.now()) {
    const stmt = bumpStmts.get(field);
    if (!stmt) throw new Error(`Kolom server_daily nggak dikenal: ${field}`);
    stmt.run(guildId, wibDayKey(now));
}

/** Jumlah hitungan dari dayKey `fromDay` sampai sebelum `toDay`. */
export function sumDaily(guildId, fromDay, toDay) {
    return sumStmt.get(guildId, fromDay, toDay);
}
