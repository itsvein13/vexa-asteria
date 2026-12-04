import { MEMORY } from "../../config/memory.js";
import { saveNote } from "../../database/memory.js";
import { extractNote, detectSource, cleanNote } from "./notes.js";

const NONE = "";

/**
 * Jawaban AI → teks yang dikirim + tanda 📝 kalau ada yang kecatet.
 * Nggak pernah throw: gagal nyimpen cuma bikin tandanya nggak muncul.
 * @returns {{ text: string, footer: string }}
 */
export function rememberFromAnswer({ guildId, userId, prompt, answer, autoEnabled, now = Date.now(), save = saveNote }) {

    const { answer: text, note } = extractNote(answer);
    if (!note) return { text, footer: NONE };

    const source = detectSource(prompt);
    if (source === "vexa" && !autoEnabled) return { text, footer: NONE };

    const clean = cleanNote(note);
    if (!clean) return { text, footer: NONE };

    let status;

    try {
        ({ status } = save(guildId, userId, clean, source, now));
    } catch (error) {
        console.error("⚠️ Gagal nyimpen catatan Vexa:", error.message);
        return { text, footer: NONE };
    }

    if (status === "saved") return { text, footer: `-# 📝 gue inget: ${clean}` };

    if (status === "full" && source === "member") {
        return { text, footer: `-# 📝 catatan gue soal lu udah penuh (${MEMORY.maxNotes}/${MEMORY.maxNotes}), hapus dulu lewat /vexa-inget` };
    }

    return { text, footer: NONE };

}
