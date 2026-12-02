import { createCanvas, loadImage } from "canvas";
import path from "path";
import "./registerFonts.js";
import { drawLevelUpCard, WIDTH, HEIGHT } from "./levelUpDraw.js";
import { loadEmojis } from "./emojiImages.js";

// Banner naik level: background dari Photoshop (src/assets/levelup),
// gambarnya diurus levelUpDraw.js, warnanya di config/levelUpTiers.js.

const BACKGROUND_PATH = path.join(
    process.cwd(), "src", "assets", "levelup", "levelup-bg.png"
);

let cachedBackground = null;

/**
 * `avatarURL` boleh URL atau path file; kalau gagal dimuat, diganti
 * kotak dengan huruf depan nama.
 * @returns {Promise<Buffer>} PNG
 */
export async function generateLevelUpCard({ avatarURL, username, level, bonus, roleName = null, mainRole = null }) {

    const canvas = createCanvas(WIDTH, HEIGHT);
    const ctx = canvas.getContext("2d");

    if (!cachedBackground) cachedBackground = await loadImage(BACKGROUND_PATH);

    let avatar = null;
    try {
        if (avatarURL) avatar = await loadImage(avatarURL);
    } catch {
        avatar = null;
    }

    const emojis = await loadEmojis(username, mainRole, roleName);

    drawLevelUpCard(ctx, { background: cachedBackground, avatar, username, level, bonus, roleName, mainRole, emojis });

    return canvas.toBuffer("image/png");

}
