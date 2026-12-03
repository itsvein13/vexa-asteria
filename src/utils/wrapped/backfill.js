import { ChannelType, PermissionFlagsBits, SnowflakeUtil } from "discord.js";
import { saveActivity, deleteActivityBefore } from "../../database/activity.js";
import { wibDayKey } from "../../database/daily.js";
import { flushActivity } from "../activityTracker.js";
import { WRAPPED } from "../../config/wrapped.js";

// Narik history chat Discord sejak awal tahun Wrapped ke tabel activity.
// Isi pesan nggak disimpen, cuma dihitung. Aman dijalanin ulang: semua
// hitungan sebelum jam ini dihapus dulu, terus dihitung ulang dari Discord.

const HOUR_MS = 60 * 60 * 1000;
const WIB_OFFSET_MS = 7 * HOUR_MS;
const NEEDED = [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.ReadMessageHistory];

const MESSAGE_CHANNELS = [ChannelType.GuildText, ChannelType.GuildAnnouncement, ChannelType.GuildVoice, ChannelType.GuildStageVoice];
const THREAD_PARENTS = [ChannelType.GuildText, ChannelType.GuildAnnouncement, ChannelType.GuildForum, ChannelType.GuildMedia];

const wibHour = ts => new Date(ts + WIB_OFFSET_MS).getUTCHours();

let running = false;

export const isBackfillRunning = () => running;

/** Hitung chat satu channel/thread di [start, end). Balikin baris buat saveActivity. */
export async function countChannelHistory(channel, { start, end }) {

    const channelId = channel.isThread() ? channel.parentId : channel.id;
    const counts = new Map();
    let total = 0;
    let before = SnowflakeUtil.generate({ timestamp: end }).toString();

    for (;;) {
        // cache: false biar ratusan ribu pesan nggak numpuk di RAM.
        const page = await channel.messages.fetch({ limit: 100, before, cache: false });
        if (page.size === 0) break;

        let oldest = null;
        for (const message of page.values()) {
            if (!oldest || message.createdTimestamp < oldest.createdTimestamp) oldest = message;
            const ts = message.createdTimestamp;
            if (message.author.bot || message.system || ts < start || ts >= end) continue;
            const key = `${wibDayKey(ts)}|${message.author.id}|${wibHour(ts)}`;
            counts.set(key, (counts.get(key) ?? 0) + 1);
            total++;
        }

        if (page.size < 100 || oldest.createdTimestamp < start) break;
        before = oldest.id;
    }

    const entries = [...counts].map(([key, messages]) => {
        const [day, userId, hour] = key.split("|");
        return { guildId: channel.guildId, day: Number(day), userId, hour: Number(hour), channelId, messages };
    });

    return { entries, total };

}

async function collectSources(guild) {

    const me = guild.members.me;
    const canRead = channel => channel.permissionsFor(me)?.has(NEEDED) ?? false;
    const sources = new Map();
    let skipped = 0;

    for (const channel of guild.channels.cache.values()) {
        if (!MESSAGE_CHANNELS.includes(channel.type)) continue;
        if (canRead(channel)) sources.set(channel.id, channel);
        else skipped++;
    }

    const isPublicThread = thread => thread.type !== ChannelType.PrivateThread;

    const { threads } = await guild.channels.fetchActiveThreads();
    for (const thread of threads.values()) {
        if (isPublicThread(thread) && canRead(thread)) sources.set(thread.id, thread);
    }

    // Disalin dulu: fetchArchived nambahin thread ke cache yang lagi di-loop.
    for (const parent of [...guild.channels.cache.values()]) {
        if (!THREAD_PARENTS.includes(parent.type) || !canRead(parent)) continue;
        try {
            let before;
            for (;;) {
                const { threads: page, hasMore } = await parent.threads.fetchArchived({ type: "public", before, limit: 100 });
                let oldest = Infinity;
                for (const thread of page.values()) {
                    oldest = Math.min(oldest, thread.archiveTimestamp ?? 0);
                    if ((thread.archiveTimestamp ?? 0) >= WRAPPED.startMs) sources.set(thread.id, thread);
                }
                if (!hasMore || page.size === 0 || oldest < WRAPPED.startMs) break;
                before = new Date(oldest);
            }
        } catch (error) {
            console.error(`⚠️ Backfill: thread arsip #${parent.name ?? parent.id} gagal diambil:`, error.message);
        }
    }

    return { sources: [...sources.values()], skipped };

}

export async function runBackfill(guild, onProgress = () => {}, now = Date.now()) {

    if (running) throw Object.assign(new Error("Backfill lagi jalan"), { code: "BACKFILL_RUNNING" });
    running = true;

    try {
        flushActivity();

        const cutoff = Math.floor(now / HOUR_MS) * HOUR_MS;
        deleteActivityBefore(guild.id, wibDayKey(cutoff), wibHour(cutoff));

        const { sources, skipped: noAccess } = await collectSources(guild);
        const range = { start: WRAPPED.startMs, end: cutoff };
        let read = 0;
        let skipped = noAccess;
        let chats = 0;

        for (const [i, source] of sources.entries()) {
            try {
                const { entries, total } = await countChannelHistory(source, range);
                saveActivity(entries);
                chats += total;
                read++;
            } catch (error) {
                skipped++;
                console.error(`⚠️ Backfill: #${source.name ?? source.id} dilewatin:`, error.message);
            }
            onProgress({ done: i + 1, total: sources.length, chats });
        }

        return { read, skipped, chats };
    } finally {
        running = false;
    }

}
