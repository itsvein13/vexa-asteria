import db from "./db.js";

// Status mode vakum owner. Nggak ada baris = nggak vakum.

const setStmt = db.prepare(`
    INSERT INTO away_mode (guild_id, until_at, started_at) VALUES (?, ?, ?)
    ON CONFLICT (guild_id) DO UPDATE SET until_at = excluded.until_at
`);
const getStmt = db.prepare("SELECT until_at AS untilAt, started_at AS startedAt FROM away_mode WHERE guild_id = ?");
const clearStmt = db.prepare("DELETE FROM away_mode WHERE guild_id = ?");

/** Nyalain (atau ganti tanggal) mode vakum. */
export function setAway(guildId, untilAt, now = Date.now()) {
    setStmt.run(guildId, untilAt, now);
}

/** @returns {boolean} true kalau tadinya nyala */
export function clearAway(guildId) {
    return clearStmt.run(guildId).changes > 0;
}

/** Status vakum sekarang, atau null. Yang udah lewat tanggalnya dibuang. */
export function getAway(guildId, now = Date.now()) {
    const row = getStmt.get(guildId);
    if (!row) return null;
    if (row.untilAt < now) {
        clearStmt.run(guildId);
        return null;
    }
    return row;
}
