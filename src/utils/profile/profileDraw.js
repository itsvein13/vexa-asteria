import { getLevelUpTier } from "../../config/levelUpTiers.js";
import { INK, MUTED, fitFont, drawSpaced, drawRich, paint, drawPolaroid, plainText } from "../levelUpDraw.js";

// Gambar profile card ke kanvas 1600x900 di atas background Photoshop
// (src/assets/profile). Murni Canvas 2D, jadi dipakai bot (node-canvas)
// dan halaman preview di browser. Warna ikut tier level-up, sama kayak
// banner naik level.

export const WIDTH = 1600;
export const HEIGHT = 900;

const COL_X = 548;
const COL_RIGHT = 1460;

export const LAYOUT = {
    polaroid: { x: 150, y: 128, photo: 300, side: 16, top: 16, bottom: 70, rotateDeg: -4, captionSize: 28 },
    mainRole: { y: 196, size: 28, spacing: 7 },
    name: { y: 298, size: 104, minSize: 52 },
    subline: { y: 356, size: 32, minSize: 24 },
    level: { labelY: 440, y: 528, size: 100, labelSize: 24, spacing: 6 },
    xp: { y: 478, height: 22, gap: 34, textY: 534, textSize: 24 },
    stats: { y: 582, height: 112, gap: 20 },
    badges: { x: 156, labelY: 598, cy: 660, r: 34, step: 84, captionY: 716 },
    games: { labelY: 752, y: 770, width: 72, height: 96, step: 86, max: 5 }
};

const PAPER = "rgba(246,243,236,0.86)";
const LINE = "rgba(31,29,26,0.14)";

function roundRectPath(ctx, x, y, w, h, r) {
    const radius = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.arcTo(x + w, y, x + w, y + h, radius);
    ctx.arcTo(x + w, y + h, x, y + h, radius);
    ctx.arcTo(x, y + h, x, y, radius);
    ctx.arcTo(x, y, x + w, y, radius);
    ctx.closePath();
}

function sectionLabel(ctx, text, x, y) {
    ctx.font = "600 20px Poppins";
    ctx.fillStyle = MUTED;
    drawSpaced(ctx, text, x, y, 5);
}

function formatMonthYear(date) {
    if (!date) return "-";
    return new Date(date).toLocaleDateString("en-US", { month: "short", year: "numeric" });
}

function drawLevelAndXP(ctx, { level, currentXP, xpNeeded }, tier) {

    const lv = LAYOUT.level;

    ctx.font = `600 ${lv.labelSize}px Poppins`;
    ctx.fillStyle = tier.label;
    drawSpaced(ctx, "LEVEL", COL_X, lv.labelY, lv.spacing);

    const text = String(level);
    ctx.font = `bold ${lv.size}px Poppins`;
    ctx.textAlign = "left";
    const numberWidth = ctx.measureText(text).width;

    // Warna terang di atas kertas cream gampang tenggelam → kasih garis gelap.
    if (tier.outline) {
        ctx.lineJoin = "round";
        ctx.strokeStyle = "rgba(31,29,26,0.9)";
        ctx.lineWidth = 5;
        ctx.strokeText(text, COL_X - 4, lv.y);
    }

    ctx.save();
    if (tier.glow) {
        ctx.shadowColor = tier.glow;
        ctx.shadowBlur = 24;
    }
    ctx.fillStyle = paint(ctx, tier.colors, COL_X, lv.y - lv.size * 0.72, COL_X + numberWidth, lv.y);
    ctx.fillText(text, COL_X - 4, lv.y);
    ctx.restore();

    // Bar XP di sebelah angka level.
    const xp = LAYOUT.xp;
    const barX = COL_X + numberWidth + xp.gap;
    const barW = COL_RIGHT - barX;
    const ratio = xpNeeded > 0 ? Math.max(0, Math.min(1, currentXP / xpNeeded)) : 0;

    roundRectPath(ctx, barX, xp.y, barW, xp.height, xp.height / 2);
    ctx.fillStyle = "rgba(31,29,26,0.12)";
    ctx.fill();

    if (ratio > 0) {
        const fillW = Math.max(xp.height, barW * ratio);
        roundRectPath(ctx, barX, xp.y, fillW, xp.height, xp.height / 2);
        ctx.save();
        if (tier.glow) {
            ctx.shadowColor = tier.glow;
            ctx.shadowBlur = 16;
        }
        ctx.fillStyle = paint(ctx, tier.colors, barX, 0, barX + fillW, 0);
        ctx.fill();
        ctx.restore();
        if (tier.outline) {
            ctx.strokeStyle = "rgba(31,29,26,0.55)";
            ctx.lineWidth = 2;
            ctx.stroke();
        }
    }

    const fmt = n => Number(n).toLocaleString("en-US");
    ctx.font = `600 ${xp.textSize}px Poppins`;
    ctx.fillStyle = MUTED;
    ctx.textAlign = "right";
    ctx.fillText(`${fmt(currentXP)} / ${fmt(xpNeeded)} XP`, COL_RIGHT, xp.textY);
    ctx.textAlign = "left";

}

function drawStats(ctx, items, tier) {

    const st = LAYOUT.stats;
    const cardW = (COL_RIGHT - COL_X - st.gap * (items.length - 1)) / items.length;

    items.forEach(([label, value], i) => {

        const x = COL_X + i * (cardW + st.gap);

        ctx.save();
        ctx.shadowColor = "rgba(0,0,0,0.10)";
        ctx.shadowBlur = 10;
        ctx.shadowOffsetY = 3;
        roundRectPath(ctx, x, st.y, cardW, st.height, 8);
        ctx.fillStyle = PAPER;
        ctx.fill();
        ctx.restore();

        ctx.strokeStyle = LINE;
        ctx.lineWidth = 2;
        ctx.stroke();

        // Strip warna tier di kiri kartu.
        ctx.save();
        roundRectPath(ctx, x, st.y, cardW, st.height, 8);
        ctx.clip();
        ctx.fillStyle = paint(ctx, tier.colors, 0, st.y, 0, st.y + st.height);
        ctx.fillRect(x, st.y, 7, st.height);
        ctx.restore();

        ctx.font = "600 18px Poppins";
        ctx.fillStyle = MUTED;
        drawSpaced(ctx, label, x + 26, st.y + 40, 4);

        fitFont(ctx, value, "bold", 38, 22, cardW - 44);
        ctx.fillStyle = INK;
        ctx.textAlign = "left";
        ctx.fillText(value, x + 26, st.y + 88);

    });

}

function drawBadges(ctx, badges) {

    const b = LAYOUT.badges;
    sectionLabel(ctx, "BADGES", b.x, b.labelY);

    if (!badges.length) {
        ctx.font = "600 22px Poppins";
        ctx.fillStyle = "rgba(92,85,72,0.7)";
        ctx.fillText("No badges yet", b.x, b.cy + 8);
        return;
    }

    badges.slice(0, 4).forEach((badge, i) => {

        const cx = b.x + b.r + i * b.step;

        ctx.save();
        ctx.shadowColor = "rgba(0,0,0,0.25)";
        ctx.shadowBlur = 8;
        ctx.shadowOffsetY = 3;
        ctx.beginPath();
        ctx.arc(cx, b.cy, b.r, 0, Math.PI * 2);
        ctx.fillStyle = INK;
        ctx.fill();
        ctx.restore();

        ctx.beginPath();
        ctx.arc(cx, b.cy, b.r - 5, 0, Math.PI * 2);
        ctx.strokeStyle = "rgba(241,238,230,0.35)";
        ctx.lineWidth = 2;
        ctx.stroke();

        if (badge.icon) {
            const size = b.r * 1.05;
            ctx.drawImage(badge.icon, cx - size / 2, b.cy - size / 2, size, size);
        } else {
            ctx.font = "bold 28px Poppins";
            ctx.fillStyle = "#F1EEE6";
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillText(badge.label.slice(0, 1).toUpperCase(), cx, b.cy + 2);
            ctx.textBaseline = "alphabetic";
        }

        ctx.font = "600 15px Poppins";
        ctx.fillStyle = MUTED;
        ctx.textAlign = "center";
        ctx.fillText(badge.label, cx, b.captionY);
        ctx.textAlign = "left";

    });

}

/** Cover game dipotong ala "object-fit: cover". */
function drawCover(ctx, image, x, y, w, h) {
    const scale = Math.max(w / image.width, h / image.height);
    const sw = w / scale;
    const sh = h / scale;
    ctx.drawImage(image, (image.width - sw) / 2, (image.height - sh) / 2, sw, sh, x, y, w, h);
}

function drawGames(ctx, games) {

    const g = LAYOUT.games;
    sectionLabel(ctx, "ACTIVE GAMES", COL_X, g.labelY);

    if (!games.length) {
        ctx.font = "600 22px Poppins";
        ctx.fillStyle = "rgba(92,85,72,0.7)";
        ctx.fillText("No games picked yet", COL_X, g.y + 40);
        return;
    }

    const shown = games.length > g.max ? games.slice(0, g.max - 1) : games;

    shown.forEach((game, i) => {

        const x = COL_X + i * g.step;
        const border = 4;

        ctx.save();
        ctx.translate(x + g.width / 2, g.y + g.height / 2);
        ctx.rotate(((i % 2 ? 2.5 : -2.5) * Math.PI) / 180);

        const left = -g.width / 2;
        const top = -g.height / 2;

        ctx.save();
        ctx.shadowColor = "rgba(0,0,0,0.28)";
        ctx.shadowBlur = 8;
        ctx.shadowOffsetY = 3;
        ctx.fillStyle = "#F7F5EF";
        ctx.fillRect(left, top, g.width, g.height);
        ctx.restore();

        const ix = left + border;
        const iy = top + border;
        const iw = g.width - border * 2;
        const ih = g.height - border * 2;

        if (game.icon) {
            drawCover(ctx, game.icon, ix, iy, iw, ih);
        } else {
            ctx.fillStyle = INK;
            ctx.fillRect(ix, iy, iw, ih);
            const initials = game.name.split(/\s+/).map(w => w[0]).join("").slice(0, 3).toUpperCase();
            ctx.font = "bold 22px Poppins";
            ctx.fillStyle = "#F1EEE6";
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillText(initials, 0, 2);
            ctx.textBaseline = "alphabetic";
            ctx.textAlign = "left";
        }

        ctx.restore();

    });

    // Kelebihan game → kartu "+N".
    if (games.length > shown.length) {
        const x = COL_X + shown.length * g.step;
        roundRectPath(ctx, x, g.y, g.width, g.height, 6);
        ctx.strokeStyle = "rgba(92,85,72,0.6)";
        ctx.lineWidth = 2;
        ctx.setLineDash([8, 6]);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.font = "bold 26px Poppins";
        ctx.fillStyle = MUTED;
        ctx.textAlign = "center";
        ctx.fillText(`+${games.length - shown.length}`, x + g.width / 2, g.y + g.height / 2 + 9);
        ctx.textAlign = "left";
    }

}

/** Bingkai emas di pinggir card (owner). */
function drawFoilBorder(ctx, tier) {

    const gold = paint(ctx, tier.colors, 0, 0, WIDTH, HEIGHT);

    ctx.save();
    ctx.shadowColor = tier.glow;
    ctx.shadowBlur = 20;
    ctx.strokeStyle = gold;
    ctx.lineWidth = 6;
    ctx.strokeRect(16, 16, WIDTH - 32, HEIGHT - 32);
    ctx.restore();

    ctx.strokeStyle = gold;
    ctx.lineWidth = 2;
    ctx.strokeRect(28, 28, WIDTH - 56, HEIGHT - 56);

    // Belah ketupat kecil di tiap pojok.
    for (const [x, y] of [[22, 22], [WIDTH - 22, 22], [22, HEIGHT - 22], [WIDTH - 22, HEIGHT - 22]]) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(Math.PI / 4);
        ctx.fillStyle = gold;
        ctx.fillRect(-9, -9, 18, 18);
        ctx.strokeStyle = "rgba(31,29,26,0.6)";
        ctx.lineWidth = 1.5;
        ctx.strokeRect(-9, -9, 18, 18);
        ctx.restore();
    }

}

/** Segel emas bermahkota, nempel di pojok kanan atas polaroid (owner). */
function drawSeal(ctx, tier) {

    const cx = 466;
    const cy = 136;
    const r = 60;

    ctx.save();
    ctx.shadowColor = tier.glow;
    ctx.shadowBlur = 26;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = paint(ctx, tier.colors, cx - r, cy - r, cx + r, cy + r);
    ctx.fill();
    ctx.restore();

    ctx.beginPath();
    ctx.arc(cx, cy, r - 9, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(58,42,5,0.75)";
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Mahkota.
    ctx.save();
    ctx.translate(cx, cy - 10);
    ctx.beginPath();
    ctx.moveTo(-28, 14);
    ctx.lineTo(-28, -10);
    ctx.lineTo(-14, 2);
    ctx.lineTo(0, -18);
    ctx.lineTo(14, 2);
    ctx.lineTo(28, -10);
    ctx.lineTo(28, 14);
    ctx.closePath();
    ctx.fillStyle = "#3A2A05";
    ctx.fill();
    for (const [x, y] of [[-28, -12], [0, -20], [28, -12]]) {
        ctx.beginPath();
        ctx.arc(x, y, 4, 0, Math.PI * 2);
        ctx.fill();
    }
    ctx.restore();

    ctx.font = "bold 15px Poppins";
    ctx.fillStyle = "#3A2A05";
    drawSpaced(ctx, "OWNER", cx, cy + 34, 4, "center");

}

/** Cap tinta miring di pojok bawah foto polaroid (admin). */
function drawStamp(ctx, { text, color }) {

    ctx.save();
    ctx.translate(372, 392);
    ctx.rotate((-10 * Math.PI) / 180);
    ctx.globalAlpha = 0.9;

    ctx.font = "bold 34px Poppins";
    const spacing = 6;
    const textW = [...text].reduce((sum, c) => sum + ctx.measureText(c).width, 0) + spacing * (text.length - 1);
    const w = textW + 44;
    const h = 62;

    ctx.strokeStyle = color;
    ctx.lineWidth = 4;
    ctx.strokeRect(-w / 2, -h / 2, w, h);
    ctx.lineWidth = 1.5;
    ctx.strokeRect(-w / 2 + 6, -h / 2 + 6, w - 12, h - 12);

    ctx.fillStyle = color;
    ctx.textBaseline = "middle";
    drawSpaced(ctx, text, 0, 2, spacing, "center");
    ctx.textBaseline = "alphabetic";

    ctx.restore();

}

/**
 * Gambar seluruh profile card. Gambar (background, avatar, icon) harus
 * udah dimuat; avatar/icon boleh null.
 *
 * @param data.badges [{ label, icon }]
 * @param data.games  [{ name, icon }]
 * @param data.tier    opsional, nimpa warna tier (tema shop / card staff)
 * @param data.special opsional, hiasan card staff (lihat config/profileSpecials.js)
 * @returns tier yang dipakai
 */
export function drawProfileCard(ctx, data) {

    const {
        background, avatar, displayName, username, mainRole = null, vibe = null,
        level, currentXP, xpNeeded, rank, shards, streak, joinedAt, discordSince,
        badges = [], games = [], special = null, emojis = null
    } = data;

    const tier = data.tier ?? getLevelUpTier(level);
    const name = plainText(displayName);

    ctx.drawImage(background, 0, 0, WIDTH, HEIGHT);

    if (special?.foil) drawFoilBorder(ctx, tier);

    drawPolaroid(ctx, avatar, name, tier, LAYOUT.polaroid);

    if (special?.seal) drawSeal(ctx, tier);
    if (special?.stamp) drawStamp(ctx, special.stamp);

    const textWidth = COL_RIGHT - COL_X;

    if (mainRole) {
        const mr = LAYOUT.mainRole;
        ctx.font = `600 ${mr.size}px Poppins`;
        ctx.fillStyle = tier.label;
        drawSpaced(ctx, plainText(mainRole).toUpperCase(), COL_X + 2, mr.y, mr.spacing, "left", emojis);
    }

    const nm = LAYOUT.name;
    fitFont(ctx, name, "bold", nm.size, nm.minSize, textWidth);
    ctx.fillStyle = INK;
    drawRich(ctx, name, COL_X - 4, nm.y, { emojis });

    const sub = LAYOUT.subline;
    const subText = [`@${username}`, rank ? `Rank #${rank}` : null, vibe].filter(Boolean).join("  ·  ");
    fitFont(ctx, subText, "600", sub.size, sub.minSize, textWidth);
    ctx.fillStyle = MUTED;
    ctx.fillText(subText, COL_X, sub.y);

    drawLevelAndXP(ctx, { level, currentXP, xpNeeded }, tier);

    drawStats(ctx, [
        ["SHARDS", Number(shards ?? 0).toLocaleString("en-US")],
        ["STREAK", streak > 0 ? `${streak} ${streak === 1 ? "day" : "days"}` : "-"],
        ["JOIN SERVER", formatMonthYear(joinedAt)],
        ["JOIN DISCORD", formatMonthYear(discordSince)]
    ], tier);

    drawBadges(ctx, badges);
    drawGames(ctx, games);

    return tier;

}
