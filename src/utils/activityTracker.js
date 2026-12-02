import { saveActivity, pruneActivity } from "../database/activity.js";
import { wibDayKey } from "../database/daily.js";

// Pencatat aktivitas: hitungan chat ditampung di RAM, terus ditulis ke
// database semenit sekali biar VPS nggak nulis ke disk tiap ada pesan.
// Isi pesan nggak pernah disimpen, cuma jumlahnya.

const WIB_OFFSET_MS = 7 * 60 * 60 * 1000;
const FLUSH_INTERVAL_MS = 60 * 1000;
const PRUNE_INTERVAL_MS = 24 * 60 * 60 * 1000;
const KEEP_DAYS = 400; // ~13 bulan, Wrapped tahunan masih kebagian data

// "guild|day|user|hour|channel" → jumlah pesan yang belum ditulis
let pending = new Map();
let started = false;

/** Nambah 1 ke hitungan chat member. Nggak nyentuh database. */
export function trackMessage(message) {

    if (message.author.bot || !message.guildId) return;

    const ts = message.createdTimestamp;
    const hour = new Date(ts + WIB_OFFSET_MS).getUTCHours();

    // Thread dihitung ke channel induknya. Channel biasa juga punya
    // parentId (kategorinya), makanya dicek isThread() dulu.
    const channelId = message.channel.isThread() ? message.channel.parentId : message.channelId;

    const key = [message.guildId, wibDayKey(ts), message.author.id, hour, channelId].join("|");
    pending.set(key, (pending.get(key) ?? 0) + 1);

}

/** Tulis hitungan di RAM ke database. Kalau gagal, hitungannya dibalikin buat dicoba lagi. */
export function flushActivity() {

    if (pending.size === 0) return;

    const batch = pending;
    pending = new Map();

    try {

        saveActivity([...batch].map(([key, messages]) => {
            const [guildId, day, userId, hour, channelId] = key.split("|");
            return { guildId, day: Number(day), userId, hour: Number(hour), channelId, messages };
        }));

    } catch (error) {

        console.error("⚠️ Hitungan chat gagal disimpen, dicoba lagi nanti:", error.message);

        for (const [key, count] of batch) {
            pending.set(key, (pending.get(key) ?? 0) + count);
        }

    }

}

function pruneOldActivity() {
    try {
        const removed = pruneActivity(wibDayKey(Date.now()) - KEEP_DAYS);
        if (removed) console.log(`🧹 Hitungan chat lama dihapus: ${removed} baris`);
    } catch (error) {
        console.error("⚠️ Hitungan chat lama gagal dihapus:", error.message);
    }
}

/** Mulai jadwal tulis + bersih-bersih data lama. Aman dipanggil berkali-kali. */
export function startActivityTracker() {

    if (started) return;
    started = true;

    setInterval(flushActivity, FLUSH_INTERVAL_MS).unref();

    pruneOldActivity();
    setInterval(pruneOldActivity, PRUNE_INTERVAL_MS).unref();

    // pm2 restart/stop ngirim SIGINT. Simpen dulu hitungan yang masih di RAM.
    for (const signal of ["SIGINT", "SIGTERM"]) {
        process.once(signal, () => {
            flushActivity();
            process.exit(0);
        });
    }

}
