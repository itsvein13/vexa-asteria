import db from "./db.js";
import { MEMORY } from "../config/memory.js";

const listStmt = db.prepare(
    "SELECT id, text, source, created_at FROM ai_memory WHERE guild_id = ? AND user_id = ? ORDER BY created_at, id"
);
const insertStmt = db.prepare(
    "INSERT INTO ai_memory (guild_id, user_id, text, source, created_at) VALUES (?, ?, ?, ?, ?)"
);
const oldestVexaStmt = db.prepare(
    "SELECT id FROM ai_memory WHERE guild_id = ? AND user_id = ? AND source = 'vexa' ORDER BY created_at, id LIMIT 1"
);
const deleteOneStmt = db.prepare("DELETE FROM ai_memory WHERE id = ? AND guild_id = ? AND user_id = ?");
const deleteAllStmt = db.prepare("DELETE FROM ai_memory WHERE guild_id = ? AND user_id = ?");
const autoStmt = db.prepare("SELECT auto_enabled FROM ai_memory_settings WHERE guild_id = ? AND user_id = ?");
const setAutoStmt = db.prepare(`
    INSERT INTO ai_memory_settings (guild_id, user_id, auto_enabled) VALUES (?, ?, ?)
    ON CONFLICT (guild_id, user_id) DO UPDATE SET auto_enabled = excluded.auto_enabled
`);
const deleteSettingsStmt = db.prepare("DELETE FROM ai_memory_settings WHERE guild_id = ? AND user_id = ?");

/** Catatan member, urut dari yang paling lama. */
export function getNotes(guildId, userId) {
    return listStmt.all(guildId, userId);
}

/**
 * Simpen satu catatan. Penuh → catatan Vexa paling lama diganti;
 * catatan dari member nggak pernah kegeser.
 * @returns {{ status: "saved" | "duplicate" | "full" }}
 */
export const saveNote = db.transaction((guildId, userId, text, source, now = Date.now()) => {

    const notes = listStmt.all(guildId, userId);
    const key = text.toLowerCase();

    if (notes.some(note => note.text.toLowerCase() === key)) return { status: "duplicate" };

    if (notes.length >= MEMORY.maxNotes) {
        const oldest = oldestVexaStmt.get(guildId, userId);
        if (!oldest) return { status: "full" };
        deleteOneStmt.run(oldest.id, guildId, userId);
    }

    insertStmt.run(guildId, userId, text, source, now);
    return { status: "saved" };

});

/** Hapus catatan pilihan; id punya member lain diabaikan. */
export const deleteNotes = db.transaction((guildId, userId, ids) =>
    ids.reduce((sum, id) => sum + deleteOneStmt.run(Number(id), guildId, userId).changes, 0)
);

export function deleteAllNotes(guildId, userId) {
    return deleteAllStmt.run(guildId, userId).changes;
}

export function isAutoEnabled(guildId, userId) {
    return (autoStmt.get(guildId, userId)?.auto_enabled ?? 1) === 1;
}

export function setAutoEnabled(guildId, userId, enabled) {
    setAutoStmt.run(guildId, userId, enabled ? 1 : 0);
}

/** Member keluar server: semua catatan + setting-nya dibuang. */
export const forgetMember = db.transaction((guildId, userId) => {
    deleteAllStmt.run(guildId, userId);
    deleteSettingsStmt.run(guildId, userId);
});
