import roles from "../../config/roles.js";
import { ONBOARDING } from "../../config/onboarding.js";
import { recordOnboardingJoin, bumpDaily } from "../../database/onboarding.js";
import { cardFiles } from "./card.js";
import { welcomeText } from "./text.js";
import safeSend from "../safeSend.js";

/** Kirim kartu + pesan welcome. Kartu gagal → teksnya tetep kekirim. */
export async function sendWelcome(member) {

    const channel = member.guild.channels.cache.get(ONBOARDING.welcomeChannelId);

    if (!channel?.isTextBased?.()) {
        console.warn("⚠️ Welcome: channel #welcome nggak ketemu, cek ONBOARDING.welcomeChannelId.");
        return false;
    }

    const files = await cardFiles(
        "welcome",
        member.user,
        member.displayName ?? member.user.username,
        `MEMBER #${member.guild.memberCount}`
    );

    const sent = await safeSend(channel, {
        content: welcomeText(member.id),
        files,
        allowedMentions: { users: [member.id] }
    });

    return Boolean(sent);

}

/**
 * Member baru: catet, kasih Initiate, kirim welcome. Pas raid,
 * welcome-nya dilewatin biar #welcome nggak kebanjiran.
 */
export async function onboardMember(member, { raid = false } = {}) {

    const guildId = member.guild.id;

    bumpDaily(guildId, "joins");
    recordOnboardingJoin(guildId, member.id);

    try {
        await member.roles.add(roles.INITIATE, "Vexa: member baru");
    } catch (error) {
        console.error(`⚠️ Gagal kasih Initiate ke ${member.user.tag}:`, error.message);
    }

    if (raid) return;

    await sendWelcome(member);

}
