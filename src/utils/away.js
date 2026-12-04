import { escapeMarkdown } from "discord.js";
import { AWAY } from "../config/onboarding.js";
import { getAway } from "../database/awayMode.js";
import safeSend from "./safeSend.js";

// Mode vakum: bales mention ke owner + kasih tau di tiket baru.
// Teksnya udah disetujui owner, jangan diubah tanpa nanya.

const WIB_OFFSET_MS = 7 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;
const MONTHS_ID = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
const MONTHS_EN = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function wibParts(ts) {
    const d = new Date(ts + WIB_OFFSET_MS);
    return { day: d.getUTCDate(), month: d.getUTCMonth(), year: d.getUTCFullYear() };
}

/** 31 Des 2026 */
export function formatDateId(ts) {
    const { day, month, year } = wibParts(ts);
    return `${day} ${MONTHS_ID[month]} ${year}`;
}

/** Dec 31, 2026 */
export function formatDateEn(ts) {
    const { day, month, year } = wibParts(ts);
    return `${MONTHS_EN[month]} ${day}, ${year}`;
}

/**
 * "31-12-2026" → akhir hari itu (23:59:59.999 WIB).
 * @returns {{ untilAt: number } | { error: "format" | "past" | "far" }}
 */
export function parseAwayDate(input, now = Date.now()) {

    const match = /^(\d{1,2})-(\d{1,2})-(\d{4})$/.exec(String(input ?? "").trim());
    if (!match) return { error: "format" };

    const [day, month, year] = match.slice(1).map(Number);
    const startUtc = Date.UTC(year, month - 1, day);
    const check = new Date(startUtc);

    // Tanggal nggak ada (31-02, 29-02 bukan kabisat) → Date.UTC geser ke bulan lain.
    if (check.getUTCFullYear() !== year || check.getUTCMonth() !== month - 1 || check.getUTCDate() !== day) {
        return { error: "format" };
    }

    const untilAt = startUtc + DAY_MS - 1 - WIB_OFFSET_MS;

    if (untilAt < now) return { error: "past" };
    if (untilAt > now + AWAY.maxDaysAhead * DAY_MS) return { error: "far" };

    return { untilAt };

}

const contacts = (joiner) => AWAY.contactRoleIds.map(id => `<@&${id}>`).join(joiner);

export function mentionReplyText(ownerName, untilAt) {
    return [
        `${ownerName} lagi vakum sampai **${formatDateId(untilAt)}**, jadi mention-nya belum bakal dibales. Buat urusan server, hubungi ${contacts(" atau ")}.`,
        `-# ${ownerName} is away until ${formatDateEn(untilAt)}. For server matters, reach out to ${contacts(" or ")}.`
    ].join("\n");
}

export function ticketNoticeText(ownerName, untilAt) {
    return [
        `${ownerName} lagi vakum sampai **${formatDateId(untilAt)}**. Order jasa tetep kecatet di tiket ini dan dibales pas dia balik. Buat komplain atau pertanyaan soal server, High Council sama Overlord yang pegang.`,
        `-# ${ownerName} is away until ${formatDateEn(untilAt)}. Service orders stay logged in this ticket and get answered when ${ownerName} is back. For complaints or server questions, High Council and Overlord will help you.`
    ].join("\n");
}

/** Nama tampilan owner di server, aman dari markdown. */
export async function ownerName(guild) {
    const member = guild.members.cache.get(guild.ownerId)
        ?? await guild.members.fetch(guild.ownerId).catch(() => null);
    return escapeMarkdown(member?.displayName ?? "Owner");
}

// Jeda balasan per member (RAM aja, reset pas restart nggak masalah).
const lastReply = new Map();

/**
 * Bales pesan yang mention owner selagi vakum. Nggak ngeping siapa-siapa.
 * @returns {Promise<boolean>} true kalau dibales
 */
export async function handleOwnerMention(message, now = Date.now()) {

    const guild = message.guild;
    const ownerId = guild?.ownerId;

    if (!ownerId || message.author.id === ownerId) return false;
    if (!message.mentions?.users?.has(ownerId)) return false;

    const away = getAway(guild.id, now);
    if (!away) return false;

    const key = `${guild.id}:${message.author.id}`;
    if (now - (lastReply.get(key) ?? -Infinity) < AWAY.replyCooldownMs) return false;

    const sent = await safeSend(message.channel, {
        content: mentionReplyText(await ownerName(guild), away.untilAt),
        reply: { messageReference: message.id, failIfNotExists: false },
        allowedMentions: { parse: [], repliedUser: false }
    });

    if (!sent) return false;

    lastReply.set(key, now);
    return true;

}

/** Pesan vakum di tiket baru (kalau lagi vakum). */
export async function postTicketNotice(channel, guild, now = Date.now()) {

    const away = getAway(guild.id, now);
    if (!away) return false;

    const sent = await safeSend(channel, {
        content: ticketNoticeText(await ownerName(guild), away.untilAt),
        allowedMentions: { parse: [] }
    });

    return Boolean(sent);

}
