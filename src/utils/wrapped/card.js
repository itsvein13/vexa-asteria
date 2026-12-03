import { createCanvas, loadImage } from "canvas";
import path from "path";
import "../registerFonts.js";
import { loadEmojis } from "../emojiImages.js";
import { getLevelUpTier } from "../../config/levelUpTiers.js";
import { getWrappedStats } from "./stats.js";
import { getRoast } from "./roast.js";
import { drawWrappedCard, WIDTH, HEIGHT } from "./wrappedDraw.js";

// Kartu Wrapped. Gambar + encode PNG lewat antrian satu-satu,
// soalnya VPS cuma 1 core. Ambil data, roast, avatar jalan di luar antrian.

const BACKGROUND_PATH = path.join(process.cwd(), "src", "assets", "wrapped", "wrapped-bg.png");

let cachedBackground = null;
let queue = Promise.resolve();

function enqueue(job) {
    const run = queue.then(job, job);
    queue = run.catch(() => {});
    return run;
}

/** @returns {Promise<Buffer>} PNG 1080x1350 */
export async function generateWrappedCard(member, { roaster = getRoast, now = Date.now() } = {}) {

    const stats = await getWrappedStats(member, now);
    const roast = await roaster(stats);

    const avatar = await loadImage(member.displayAvatarURL({ extension: "png", size: 512 }))
        .catch(() => null);
    const emojis = await loadEmojis(stats.displayName, ...stats.tiles.map(([, value]) => value), roast);

    return enqueue(async () => {
        if (!cachedBackground) cachedBackground = await loadImage(BACKGROUND_PATH);
        const canvas = createCanvas(WIDTH, HEIGHT);
        drawWrappedCard(canvas.getContext("2d"), {
            background: cachedBackground,
            avatar,
            emojis,
            tier: getLevelUpTier(stats.level),
            persona: stats.persona.name,
            displayName: stats.displayName,
            username: stats.username,
            rank: stats.rank,
            tiles: stats.tiles,
            roast
        });
        return canvas.toBuffer("image/png");
    });

}
