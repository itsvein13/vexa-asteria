import { EmbedBuilder } from "discord.js";
import { WEEKLY_REPORT, ONBOARDING } from "../config/onboarding.js";
import { EMBED_COLOR, EMBED_FOOTER } from "../config/constants.js";
import { wibDayKey } from "../database/daily.js";
import { sumDaily } from "../database/onboarding.js";
import { getAway } from "../database/awayMode.js";
import { getModLogChannel } from "../database/modLogConfig.js";
import { getReportWeek, setReportWeek, countModCases, countPending, chatSummary } from "../database/weeklyReport.js";
import { formatDateId } from "./away.js";
import { isVerified } from "./welcome/text.js";
import safeSend from "./safeSend.js";

// Laporan mingguan ke DM owner, tiap Senin jam 09.00 WIB. Isinya rekap
// Senin-Minggu minggu lalu. DM gagal → channel mod-log.

const WIB_OFFSET_MS = 7 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;
const GUILD_ID = process.env.GUILD_ID;
const MONTHS_ID = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];

/** wibDayKey hari Senin di minggu `now` (epoch day 0 = Kamis). */
export function weekKeyOf(now) {
    const day = wibDayKey(now);
    return day - ((day + 3) % 7);
}

/** 00:00 WIB di awal dayKey itu. */
const dayStartMs = dayKey => dayKey * DAY_MS - WIB_OFFSET_MS;

/** Rentang laporan buat minggu `weekKey`: Senin-Minggu sebelumnya. */
export function reportWindow(weekKey) {
    const fromDay = weekKey - 7;
    return { fromDay, toDay: weekKey, fromMs: dayStartMs(fromDay), toMs: dayStartMs(weekKey) };
}

/** "1 - 7 Des 2026", "30 Nov - 6 Des 2026", "29 Des 2026 - 4 Jan 2027" */
export function formatRange(fromDay, toDay) {
    const a = new Date(fromDay * DAY_MS);
    const b = new Date((toDay - 1) * DAY_MS);
    const [da, ma, ya] = [a.getUTCDate(), a.getUTCMonth(), a.getUTCFullYear()];
    const [db, mb, yb] = [b.getUTCDate(), b.getUTCMonth(), b.getUTCFullYear()];
    if (ya !== yb) return `${da} ${MONTHS_ID[ma]} ${ya} - ${db} ${MONTHS_ID[mb]} ${yb}`;
    if (ma !== mb) return `${da} ${MONTHS_ID[ma]} - ${db} ${MONTHS_ID[mb]} ${yb}`;
    return `${da} - ${db} ${MONTHS_ID[mb]} ${yb}`;
}

const num = n => Number(n).toLocaleString("id-ID");

export function buildReportEmbed(d) {

    const chat = d.chatTotal > 0 && d.topChannelId
        ? `${num(d.chatTotal)} pesan · paling rame: <#${d.topChannelId}>`
        : `${num(d.chatTotal)} pesan`;

    return new EmbedBuilder()
        .setColor(EMBED_COLOR)
        .setTitle("📊 Laporan mingguan Synd1cate")
        .setDescription(formatRange(d.fromDay, d.toDay))
        .addFields(
            {
                name: "Member",
                value: [
                    `Masuk ${num(d.joins)} · Keluar ${num(d.leaves)} · Verify ${num(d.verifies)}`,
                    `Belum verify lebih dari 24 jam: ${num(d.unverified)}`,
                    `Total member: ${num(d.totalMembers)}`
                ].join("\n")
            },
            {
                name: "Moderasi",
                value: [
                    `Warn ${num(d.cases.warn)} · Mute ${num(d.cases.mute)} · Kick ${num(d.cases.kick)} · Ban ${num(d.cases.ban)}`,
                    `Kick otomatis anti-raid: ${num(d.raidKicks)} · Ban otomatis anti-spam: ${num(d.spamBans)}`
                ].join("\n")
            },
            {
                name: "Nunggu keputusan",
                value: `Tiket kebuka ${num(d.tickets)} · Lamaran kreator ${num(d.creators)} · Saran ${num(d.suggestions)}`
            },
            { name: "Chat", value: chat },
            { name: "Mode vakum", value: d.awayUntil ? `nyala sampai ${formatDateId(d.awayUntil)}` : "mati" }
        )
        .setFooter(EMBED_FOOTER);

}

/** Kumpulin angka laporan minggu `weekKey`. */
export async function collectReport(guild, weekKey, now = Date.now()) {

    const { fromDay, toDay, fromMs, toMs } = reportWindow(weekKey);
    const daily = sumDaily(guild.id, fromDay, toDay);
    const chat = chatSummary(guild.id, fromDay, toDay);

    const members = await guild.members.fetch();
    const cutoff = now - ONBOARDING.reminderAfterMs;
    const unverified = [...members.values()].filter(m =>
        !m.user.bot && !isVerified(m) && (m.joinedTimestamp ?? 0) <= cutoff
    ).length;

    return {
        fromDay, toDay,
        joins: daily.joins, leaves: daily.leaves, verifies: daily.verifies,
        raidKicks: daily.raidKicks, spamBans: daily.spamBans,
        unverified,
        totalMembers: guild.memberCount,
        cases: countModCases(guild.id, fromMs, toMs),
        ...countPending(guild.id),
        chatTotal: chat.total,
        topChannelId: chat.topChannelId,
        awayUntil: getAway(guild.id, now)?.untilAt ?? null
    };

}

/** DM ke owner; gagal → mod-log. @returns {"dm" | "modlog" | "failed"} */
export async function deliverReport(guild, embed) {

    try {
        const owner = await guild.members.fetch(guild.ownerId);
        await owner.send({ embeds: [embed] });
        return "dm";
    } catch (error) {
        console.warn(`⚠️ Laporan mingguan: DM ke owner gagal (${error.message}), coba mod-log.`);
    }

    const channelId = getModLogChannel(guild.id);
    const channel = channelId ? guild.channels.cache.get(channelId) : null;

    if (channel && await safeSend(channel, { embeds: [embed] })) return "modlog";

    console.error("❌ Laporan mingguan gagal dikirim ke DM owner maupun mod-log.");
    return "failed";

}

/**
 * Kirim laporan kalau udah Senin 09.00 WIB dan minggu ini belum.
 * Pertama kali jalan cuma nyatet minggu sekarang, jadi laporan pertama
 * Senin depan (datanya baru lengkap seminggu).
 * @returns {Promise<"init" | "done" | "wait" | "dm" | "modlog" | "failed">}
 */
export async function runWeeklyReport(guild, now = Date.now()) {

    const weekKey = weekKeyOf(now);
    const last = getReportWeek(guild.id);

    if (last === null) {
        setReportWeek(guild.id, weekKey, now);
        return "init";
    }

    if (last >= weekKey) return "done";
    if (now < dayStartMs(weekKey) + WEEKLY_REPORT.hourWib * 60 * 60 * 1000) return "wait";

    // Dicatet duluan: gagal kirim pun nggak dicoba tiap 10 menit.
    setReportWeek(guild.id, weekKey, now);

    const data = await collectReport(guild, weekKey, now);
    return deliverReport(guild, buildReportEmbed(data));

}

let started = false;

/** Cek sekali pas nyala, terus tiap 10 menit. */
export function startWeeklyReport(client) {

    if (started) return;
    started = true;

    const tick = async () => {
        const guild = client.guilds.cache.get(GUILD_ID) ?? client.guilds.cache.first();
        if (!guild) return;
        try {
            await runWeeklyReport(guild);
        } catch (error) {
            console.error("⚠️ Laporan mingguan error:", error.message);
        }
    };

    tick();
    setInterval(tick, WEEKLY_REPORT.checkIntervalMs).unref();

}
