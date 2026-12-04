import { ONBOARDING } from "../../config/onboarding.js";
import { isRaidModeActive } from "../antiRaid.js";
import { cardFiles } from "./card.js";
import { boostText } from "./text.js";
import safeSend from "../safeSend.js";

// Kartu leave & ban ke #welcome, kartu boost ke channel announcement.

const DAY_MS = 24 * 60 * 60 * 1000;
const WIB_OFFSET_MS = 7 * 60 * 60 * 1000;
const MONTHS_EN = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
const BOOST_FRESH_MS = 2 * 60 * 1000;

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

function textChannel(guild, channelId, label) {
    const channel = guild.channels?.cache?.get(channelId);
    if (channel?.isTextBased?.()) return channel;
    console.warn(`⚠️ Kartu ${label}: channel ${channelId} nggak ketemu, cek config/onboarding.js.`);
    return null;
}

/** "WITH US FOR 42 DAYS"; tanggal join nggak ketauan → kosong. */
export function leaveFooter(joinedAt, now = Date.now()) {
    if (!joinedAt) return "";
    const days = Math.floor((now - joinedAt) / DAY_MS);
    if (days < 1) return "WITH US FOR LESS THAN A DAY";
    return `WITH US FOR ${days.toLocaleString("en-US")} ${days === 1 ? "DAY" : "DAYS"}`;
}

/** "5 DEC 2026" (tanggal WIB). */
export function banFooter(now = Date.now()) {
    const d = new Date(now + WIB_OFFSET_MS);
    return `${d.getUTCDate()} ${MONTHS_EN[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

/** "14 BOOSTS · LEVEL 2" */
export function boostFooter(guild) {
    const count = guild.premiumSubscriptionCount ?? 0;
    const boosts = `${count} ${count === 1 ? "BOOST" : "BOOSTS"}`;
    return guild.premiumTier ? `${boosts} · LEVEL ${guild.premiumTier}` : boosts;
}

async function isBanned(guild, userId) {
    try {
        await guild.bans.fetch({ user: userId, force: true });
        return true;
    } catch {
        // Nggak ada ban (atau bot nggak boleh liat daftar ban): anggap keluar biasa.
        return false;
    }
}

/**
 * Member keluar → kartu leave. Dilewatin pas mode raid (banyak yang
 * di-kick) dan kalau ternyata di-ban (kartu ban yang ngurus).
 */
export async function sendLeave(member) {

    const guild = member.guild;
    if (isRaidModeActive(guild.id)) return false;

    if (ONBOARDING.leaveBanCheckMs > 0) await sleep(ONBOARDING.leaveBanCheckMs);
    if (await isBanned(guild, member.id)) return false;

    const channel = textChannel(guild, ONBOARDING.welcomeChannelId, "leave");
    if (!channel) return false;

    const name = member.displayName ?? member.user.globalName ?? member.user.username;
    const files = await cardFiles("leave", member.user, name, leaveFooter(member.joinedTimestamp));
    if (!files.length) return false;

    return Boolean(await safeSend(channel, { files }));

}

/** Member di-ban → kartu ban, cuma nama. Alasannya tetep di mod-log. */
export async function sendBan(ban, now = Date.now()) {

    const channel = textChannel(ban.guild, ONBOARDING.welcomeChannelId, "ban");
    if (!channel) return false;

    const user = ban.user;
    const files = await cardFiles("ban", user, user.globalName ?? user.username, banFooter(now));
    if (!files.length) return false;

    return Boolean(await safeSend(channel, { files }));

}

/**
 * Baru mulai boost? Kalau data lama member nggak ada di cache (partial),
 * liat dari premiumSince-nya: baru banget = boost baru.
 */
export function startedBoosting(oldMember, newMember, now = Date.now()) {
    const since = newMember.premiumSinceTimestamp;
    if (!since) return false;
    if (oldMember.partial) return now - since < BOOST_FRESH_MS;
    return !oldMember.premiumSinceTimestamp;
}

// Penanda boost yang udah diumumin, biar event dobel nggak bikin kartu dobel.
const announced = new Map();

/** Dipanggil dari guildMemberUpdate. */
export async function handleBoost(oldMember, newMember, now = Date.now()) {

    if (!startedBoosting(oldMember, newMember, now)) return false;

    const key = `${newMember.guild.id}:${newMember.id}`;
    if (announced.get(key) === newMember.premiumSinceTimestamp) return false;
    announced.set(key, newMember.premiumSinceTimestamp);

    const guild = newMember.guild;
    const channel = textChannel(guild, ONBOARDING.boostChannelId, "boost");
    if (!channel) return false;

    // Jumlah boost di cache bisa telat satu, ambil yang terbaru dulu.
    await guild.fetch?.().catch(() => null);

    const files = await cardFiles("boost", newMember.user, newMember.displayName ?? newMember.user.username, boostFooter(guild));

    return Boolean(await safeSend(channel, {
        content: boostText(newMember.id),
        files,
        allowedMentions: { users: [newMember.id] }
    }));

}
