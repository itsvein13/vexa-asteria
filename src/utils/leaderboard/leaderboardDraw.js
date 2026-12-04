import { getLevelUpTier } from "../../config/levelUpTiers.js";
import { INK, MUTED, drawPolaroid, drawRich, drawSpaced, fitText, paint, plainText } from "../levelUpDraw.js";

// Kartu leaderboard 1600x900 di atas background kertas /profile.
// Murni Canvas 2D, dipake bareng bot (node-canvas) sama halaman preview.
// Posisi dalam pixel, y = baseline teks.

export const WIDTH = 1600;
export const HEIGHT = 900;

const TITLE = { x: 190, kickerY: 128, y: 214, size: 96 };

// Top 3 = polaroid yang ditempel; #1 di tengah, paling gede, digambar terakhir biar di atas.
// textMax = lebar maksimal nama/level di bawah foto, biar nggak nabrak tetangganya.
const PODIUM = [
    { rank: 2, x: 170, y: 344, photo: 184, side: 13, top: 13, bottom: 52, rotateDeg: -5, captionSize: 19, nameSize: 32, badge: 29, textMax: 230 },
    { rank: 3, x: 700, y: 356, photo: 184, side: 13, top: 13, bottom: 52, rotateDeg: 4, captionSize: 19, nameSize: 32, badge: 29, textMax: 230 },
    { rank: 1, x: 402, y: 282, photo: 236, side: 15, top: 15, bottom: 60, rotateDeg: 2, captionSize: 23, nameSize: 38, badge: 35, textMax: 250 }
];

// Rank 4-10 di kertas sebelah kanan.
const LIST = { x: 940, y: 236, w: 556, rowH: 66, pad: 14 };

const PAPER = "rgba(246,243,236,0.88)";
const LINE = "rgba(31,29,26,0.12)";

const fmt = n => Number(n).toLocaleString("en-US");

function roundRectPath(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
}

function drawTitle(ctx, guildName) {
    ctx.font = "600 22px Poppins";
    ctx.fillStyle = MUTED;
    drawSpaced(ctx, plainText(guildName).toUpperCase(), TITLE.x + 6, TITLE.kickerY, 7);

    ctx.font = `bold ${TITLE.size}px Poppins`;
    ctx.fillStyle = INK;
    ctx.textAlign = "left";
    ctx.fillText("LEADERBOARD", TITLE.x, TITLE.y);
}

/** Bulatan tinta berisi nomor rank, nempel di pojok kiri atas polaroid. */
function drawRankBadge(ctx, rank, cx, cy, r) {
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,0.30)";
    ctx.shadowBlur = 8;
    ctx.shadowOffsetY = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = INK;
    ctx.fill();
    ctx.restore();

    ctx.beginPath();
    ctx.arc(cx, cy, r - 5, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(241,238,230,0.35)";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.font = `bold ${Math.round(r * 0.95)}px Poppins`;
    ctx.fillStyle = "#F1EEE6";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(String(rank), cx, cy + 2);
    ctx.textBaseline = "alphabetic";
    ctx.textAlign = "left";
}

function drawPodiumSpot(ctx, spot, entry, emojis) {
    const tier = getLevelUpTier(entry.level);
    const name = plainText(entry.name);
    const w = spot.photo + spot.side * 2;
    const h = spot.photo + spot.top + spot.bottom;
    const cx = spot.x + w / 2;
    const maxWidth = spot.textMax;

    drawPolaroid(ctx, entry.avatar, name, tier, spot);
    drawRankBadge(ctx, spot.rank, spot.x + 4, spot.y + 6, spot.badge);

    const nameY = spot.y + h + 54;
    const shown = fitText(ctx, name, "bold", spot.nameSize, 22, maxWidth);
    ctx.fillStyle = INK;
    drawRich(ctx, shown, cx, nameY, { align: "center", emojis });

    const sub = fitText(ctx, `Level ${entry.level}  ·  ${fmt(entry.totalXP)} XP`, "600", 22, 18, maxWidth);
    ctx.fillStyle = MUTED;
    drawRich(ctx, sub, cx, nameY + 34, { align: "center" });
}

function drawRow(ctx, entry, rank, y, emojis) {
    const tier = getLevelUpTier(entry.level);
    const left = LIST.x + 30;
    const right = LIST.x + LIST.w - 30;

    ctx.font = "600 26px Poppins";
    ctx.fillStyle = MUTED;
    ctx.textAlign = "left";
    ctx.fillText(`#${rank}`, left, y + 42);

    // Angka level di kanan, warnanya ikut tier.
    const level = String(entry.level);
    ctx.font = "bold 40px Poppins";
    const levelW = ctx.measureText(level).width;
    ctx.textAlign = "right";
    if (tier.outline) {
        ctx.lineJoin = "round";
        ctx.strokeStyle = "rgba(31,29,26,0.85)";
        ctx.lineWidth = 4;
        ctx.strokeText(level, right, y + 48);
    }
    ctx.fillStyle = paint(ctx, tier.colors, right - levelW, y + 18, right, y + 48);
    ctx.fillText(level, right, y + 48);
    ctx.textAlign = "left";

    ctx.font = "600 15px Poppins";
    ctx.fillStyle = tier.label;
    drawSpaced(ctx, "LV", right - levelW - 12, y + 47, 3, "right");

    const nameX = left + 74;
    const nameMax = right - levelW - 60 - nameX;
    const shown = fitText(ctx, plainText(entry.name), "bold", 28, 24, nameMax);
    ctx.fillStyle = INK;
    drawRich(ctx, shown, nameX, y + 32, { emojis });

    ctx.font = "600 19px Poppins";
    ctx.fillStyle = MUTED;
    ctx.fillText(`${fmt(entry.totalXP)} XP`, nameX, y + 56);
}

function drawList(ctx, rest, emojis) {
    const height = LIST.pad * 2 + rest.length * LIST.rowH;

    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,0.10)";
    ctx.shadowBlur = 12;
    ctx.shadowOffsetY = 3;
    roundRectPath(ctx, LIST.x, LIST.y, LIST.w, height, 10);
    ctx.fillStyle = PAPER;
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = LINE;
    ctx.lineWidth = 2;
    ctx.stroke();

    rest.forEach((entry, i) => {
        const y = LIST.y + LIST.pad + i * LIST.rowH;
        if (i > 0) {
            ctx.fillStyle = LINE;
            ctx.fillRect(LIST.x + 24, y, LIST.w - 48, 2);
        }
        drawRow(ctx, entry, i + 4, y, emojis);
    });
}

/**
 * Gambar seluruh kartu. Gambar (background, avatar) harus udah dimuat;
 * avatar boleh null → kotak dengan huruf depan nama.
 *
 * @param data.entries [{ name, level, totalXP, avatar }] urut dari rank 1, maks 10
 */
export function drawLeaderboardCard(ctx, { background, guildName, entries, emojis = null }) {
    ctx.drawImage(background, 0, 0, WIDTH, HEIGHT);

    drawTitle(ctx, guildName);

    for (const spot of PODIUM) {
        const entry = entries[spot.rank - 1];
        if (entry) drawPodiumSpot(ctx, spot, entry, emojis);
    }

    const rest = entries.slice(3, 10);
    if (rest.length) drawList(ctx, rest, emojis);
}
