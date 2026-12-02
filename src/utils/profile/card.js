import { createCanvas, loadImage } from "canvas";
import { AttachmentBuilder } from "discord.js";
import path from "path";
import "../registerFonts.js";
import { getProfileData } from "./data.js";
import { drawProfileCard, WIDTH, HEIGHT } from "./profileDraw.js";
import { loadIcon } from "./icons.js";
import { getMainRoleName } from "../levelUp.js";
import { loadEmojis } from "../emojiImages.js";
import GAME_ICONS from "../../config/gameIcons.js";
import THEMES from "../../config/themes.js";
import { getProfileSpecial } from "../../config/profileSpecials.js";
import LEVEL_UP_TIERS, { getLevelUpTier } from "../../config/levelUpTiers.js";
import { getActiveTheme } from "../../database/profileSettings.js";
import { getLevelData, getRank } from "../../database/levels.js";
import { getBalance } from "../../database/economy.js";
import { getDailyStreak } from "../../database/daily.js";

// Profile card: background dari Photoshop (src/assets/profile),
// gambarnya diurus profileDraw.js, warnanya ikut tier level-up.

const BACKGROUND_PATH = path.join(
    process.cwd(), "src", "assets", "profile", "profile-paper-bg.png"
);

let cachedBackground = null;

/** Tier level member; tema dari shop cuma minjem warnanya. */
function resolveTier(level, themeId) {
    const tier = getLevelUpTier(level);
    const themed = LEVEL_UP_TIERS.find(t => t.name === THEMES[themeId]?.tier);
    return themed ? { ...themed, name: tier.name } : tier;
}

/** @returns {Promise<AttachmentBuilder>} profile.png */
export async function generateProfile(member) {

    const guildId = member.guild.id;
    const profile = getProfileData(member);
    const levelData = getLevelData(member.id, guildId);

    if (!cachedBackground) cachedBackground = await loadImage(BACKGROUND_PATH);

    const avatar = await loadImage(member.displayAvatarURL({ extension: "png", size: 512 }))
        .catch(() => null);

    const badges = await Promise.all(profile.badges.map(async badge => ({
        label: badge.label,
        icon: await loadIcon("badges", badge.icon)
    })));

    const games = await Promise.all(profile.games.map(async name => ({
        name,
        icon: await loadIcon("games", GAME_ICONS[name])
    })));

    // Owner/admin dapet card spesial, nimpa tier & tema.
    const special = getProfileSpecial(member);

    const mainRole = getMainRoleName(member) ?? profile.mainRole;
    const emojis = await loadEmojis(profile.displayName, mainRole);

    const canvas = createCanvas(WIDTH, HEIGHT);

    drawProfileCard(canvas.getContext("2d"), {
        background: cachedBackground,
        avatar,
        displayName: profile.displayName,
        username: profile.username,
        mainRole,
        vibe: profile.vibe === "No vibe" ? null : profile.vibe,
        level: levelData.level,
        currentXP: levelData.currentXP,
        xpNeeded: levelData.xpNeeded,
        rank: getRank(member.id, guildId),
        shards: getBalance(member.id, guildId),
        streak: getDailyStreak(member.id, guildId),
        joinedAt: profile.joinedAt,
        discordSince: profile.discordSince,
        badges,
        games,
        tier: special?.tier ?? resolveTier(levelData.level, getActiveTheme(member.id, guildId)),
        special,
        emojis
    });

    return new AttachmentBuilder(canvas.toBuffer("image/png"), { name: "profile.png" });

}
