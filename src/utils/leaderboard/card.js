import { createCanvas, loadImage } from "canvas";
import { AttachmentBuilder } from "discord.js";
import path from "path";
import "../registerFonts.js";
import { getLeaderboard } from "../../database/levels.js";
import { loadEmojis } from "../emojiImages.js";
import { drawLeaderboardCard, WIDTH, HEIGHT } from "./leaderboardDraw.js";

// Kartu leaderboard top 10. Background-nya minjem punya /profile,
// gambarnya diurus leaderboardDraw.js.

const BACKGROUND_PATH = path.join(
    process.cwd(), "src", "assets", "profile", "profile-paper-bg.png"
);

let cachedBackground = null;

/**
 * @returns {Promise<AttachmentBuilder|null>} leaderboard.png, null kalau belum ada yang punya XP.
 * Member yang udah keluar tetep tampil pake nama akunnya.
 */
export async function generateLeaderboardCard(guild, client) {

    const rows = getLeaderboard(guild.id, 10, 0);
    if (rows.length === 0) return null;

    const users = await Promise.all(
        rows.map(row => client.users.fetch(row.userId).catch(() => null))
    );

    if (!cachedBackground) cachedBackground = await loadImage(BACKGROUND_PATH);

    const entries = await Promise.all(rows.map(async (row, i) => {

        // Nama & avatar server kalau masih member, kalau nggak pake punya akun.
        const person = guild.members.cache.get(row.userId) ?? users[i];
        const url = i < 3 ? person?.displayAvatarURL({ extension: "png", size: 256 }) : null;

        return {
            name: person?.displayName ?? users[i]?.username ?? "Unknown",
            level: row.level,
            totalXP: row.totalXP,
            avatar: url ? await loadImage(url).catch(() => null) : null
        };

    }));

    const emojis = await loadEmojis(...entries.map(entry => entry.name));

    const canvas = createCanvas(WIDTH, HEIGHT);

    drawLeaderboardCard(canvas.getContext("2d"), {
        background: cachedBackground,
        guildName: guild.name,
        entries,
        emojis
    });

    return new AttachmentBuilder(canvas.toBuffer("image/png"), { name: "leaderboard.png" });

}
