import db from "./db.js";

// SQL buat pencatat aktivitas (tabel activity & shards_flow).
// Nggak tau soal Discord; penampung RAM-nya di utils/activityTracker.js.

const WIB_OFFSET_MS = 7 * 60 * 60 * 1000;

const addActivityStmt = db.prepare(`
    INSERT INTO activity (guild_id, day, user_id, hour, channel_id, messages)
    VALUES (@guildId, @day, @userId, @hour, @channelId, @messages)
    ON CONFLICT(guild_id, day, user_id, hour, channel_id)
    DO UPDATE SET messages = messages + excluded.messages
`);

const pruneStmt = db.prepare("DELETE FROM activity WHERE day < ?");

const countStmt = db.prepare(`
    SELECT COALESCE(SUM(messages), 0) AS total
    FROM activity WHERE guild_id = ? AND day >= ?
`);

const flowStmt = db.prepare(`
    INSERT INTO shards_flow (guild_id, user_id, month, earned, spent)
    VALUES (@guildId, @userId, @month, @earned, @spent)
    ON CONFLICT(guild_id, user_id, month)
    DO UPDATE SET earned = earned + @earned, spent = spent + @spent
`);

/** Simpen banyak hitungan chat sekaligus. Baris yang udah ada, `messages`-nya ditambah. */
export const saveActivity = db.transaction(entries => {
    for (const entry of entries) addActivityStmt.run(entry);
});

/** Hapus hitungan chat sebelum hari `beforeDay` (wibDayKey). Balikin jumlah baris yang kehapus. */
export function pruneActivity(beforeDay) {
    return pruneStmt.run(beforeDay).changes;
}

const deleteBeforeStmt = db.prepare(`
    DELETE FROM activity
    WHERE guild_id = ? AND (day < ? OR (day = ? AND hour < ?))
`);

/** Hapus hitungan chat server ini sebelum jam `hour` di hari `day` (WIB). Dipake backfill. */
export function deleteActivityBefore(guildId, day, hour) {
    return deleteBeforeStmt.run(guildId, day, day, hour).changes;
}

/** Total chat di server dari hari `fromDay` (wibDayKey) sampai sekarang. */
export function countMessages(guildId, fromDay) {
    return countStmt.get(guildId, fromDay).total;
}

/** Bulan WIB dalam bentuk angka YYYYMM, mis. 202612. */
function wibMonthKey(now) {
    const d = new Date(now + WIB_OFFSET_MS);
    return d.getUTCFullYear() * 100 + d.getUTCMonth() + 1;
}

/** Catat Shards masuk (delta positif) atau keluar (delta negatif). 0 nggak dicatat. */
export function recordShards(guildId, userId, delta, now = Date.now()) {
    if (!delta) return;
    flowStmt.run({
        guildId,
        userId,
        month: wibMonthKey(now),
        earned: Math.max(delta, 0),
        spent: Math.max(-delta, 0)
    });
}
