import { createCanvas, loadImage } from "canvas";
import { AttachmentBuilder } from "discord.js";
import fs from "fs";
import path from "path";
import "../registerFonts.js";
import { plainText } from "../levelUpDraw.js";
import { loadEmojis } from "../emojiImages.js";
import { ONBOARDING } from "../../config/onboarding.js";
import { drawMemberCard, WIDTH, HEIGHT } from "./cardDraw.js";

// Render kartu member (welcome, leave, ban, boost) ke PNG. Gambarnya
// diurus cardDraw.js; background kertas profile card, gagal dimuat → polos.

export { WIDTH, HEIGHT };

const FILE_NAMES = { welcome: "welcome.png", leave: "goodbye.png", ban: "banned.png", boost: "boost.png" };

let cachedBackground;

async function loadBackground() {
    if (cachedBackground !== undefined) return cachedBackground;
    const file = path.join(process.cwd(), ONBOARDING.backgroundPath);
    cachedBackground = fs.existsSync(file) ? await loadImage(file).catch(() => null) : null;
    return cachedBackground;
}

/**
 * `avatarURL` boleh URL atau path file; gagal dimuat → huruf depan nama.
 * @returns {Promise<Buffer>} PNG
 */
export async function renderMemberCard(kind, { avatarURL, username, footer = "", seed }) {
    const canvas = createCanvas(WIDTH, HEIGHT);
    const ctx = canvas.getContext("2d");

    const background = await loadBackground();

    let avatar = null;
    try {
        if (avatarURL) avatar = await loadImage(avatarURL);
    } catch {
        avatar = null;
    }

    const emojis = await loadEmojis(plainText(username));

    drawMemberCard(ctx, kind, { background, avatar, username, footer, seed, emojis });
    return canvas.toBuffer("image/png");
}

/** Kartu siap kirim. Gagal dibikin → [] (dicatet di log), biar yang manggil bisa lanjut. */
export async function cardFiles(kind, user, name, footer) {
    try {
        const card = await renderMemberCard(kind, {
            avatarURL: user.displayAvatarURL({ extension: "png", size: 256 }),
            username: name,
            footer,
            seed: user.id
        });
        return [new AttachmentBuilder(card, { name: FILE_NAMES[kind] })];
    } catch (error) {
        console.error(`⚠️ Kartu ${kind} gagal dibikin buat ${user.tag ?? user.id}:`, error.message);
        return [];
    }
}
