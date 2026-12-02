import { EmbedBuilder, AttachmentBuilder } from "discord.js";
import { getLevelUpChannel } from "../database/levelUpConfig.js";
import { EMBED_COLOR, EMBED_FOOTER, LEVEL_UP_CHANNEL_ID } from "../config/constants.js";
import { generateLevelUpCard } from "./levelUpCard.js";
import ROLES from "../config/roles.js";
import safeSend from "./safeSend.js";

// Role utama, urut prioritas: yang pertama dipegang member yang ditampilin.
const MAIN_ROLE_PRIORITY = [
    ROLES.OWNER,
    ROLES.OVERLORD,
    ROLES.ADMIN,
    ROLES.VTUBER,
    ROLES.STREAMER,
    ROLES.LADIES,
    ROLES.WANDERER,
    ROLES.HUMAN_BEING,
    ROLES.INITIATE
];

export function getMainRoleName(member) {
    const id = MAIN_ROLE_PRIORITY.find(roleId => member?.roles?.cache?.has(roleId));
    return id ? member.roles.cache.get(id)?.name ?? null : null;
}

/**
 * Umumin member naik level, cuma di channel level-up (default
 * LEVEL_UP_CHANNEL_ID, bisa diganti /levelup-setup). Channel lain
 * nggak pernah dapet pengumuman.
 */
export async function announceLevelUp({ guild, user, level, bonus, reward }) {

    const channelId = getLevelUpChannel(guild.id) ?? LEVEL_UP_CHANNEL_ID;
    const channel = guild.channels.cache.get(channelId);

    if (!channel) return null;

    const member = guild.members?.cache?.get(user.id)
        ?? await guild.members?.fetch?.(user.id).catch(() => null)
        ?? null;

    const lines = [`🎉 ${user} leveled up to **Level ${level}**! (+${bonus} 💎)`];

    if (reward) {
        lines.push(`🏅 New role unlocked: <@&${reward.roleId}>`);
    }

    const embed = new EmbedBuilder()
        .setColor(EMBED_COLOR)
        .setDescription(lines.join("\n"))
        .setFooter(EMBED_FOOTER);

    const payload = { embeds: [embed] };

    // Banner gagal dibuat → tetap kirim embed teks.
    try {
        const png = await generateLevelUpCard({
            avatarURL: (member ?? user).displayAvatarURL?.({ extension: "png", size: 256 }) ?? null,
            username: member?.displayName ?? user.globalName ?? user.username,
            level,
            bonus,
            roleName: reward ? guild.roles.cache.get(reward.roleId)?.name ?? null : null,
            mainRole: getMainRoleName(member)
        });
        payload.files = [new AttachmentBuilder(png, { name: "levelup.png" })];
        embed.setImage("attachment://levelup.png");
    } catch (error) {
        console.error("⚠️ Banner level-up gagal dibuat:", error);
    }

    return safeSend(channel, payload);

}
