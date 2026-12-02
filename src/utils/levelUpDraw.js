import { getLevelUpTier } from "../config/levelUpTiers.js";

// Gambar banner naik level ke kanvas 1500x500. Isinya murni Canvas 2D,
// tanpa modul Node, jadi file yang sama dipakai bot (node-canvas) dan
// halaman preview di browser. Semua posisi dalam pixel.

export const WIDTH = 1500;
export const HEIGHT = 500;

export const INK = "#1F1D1A";
export const MUTED = "#5C5548";

export const LAYOUT = {
    polaroid: { x: 56, y: 182, photo: 204, side: 12, top: 12, bottom: 52, rotateDeg: -4 },
    mainRole: { x: 333, y: 248, size: 26, spacing: 6 },
    name: { x: 330, y: 322, size: 84, minSize: 44 },
    subline: { x: 332, y: 380, size: 40, minSize: 28 },
    level: { right: 1250, y: 440, size: 230, maxWidth: 330 },
    levelLabel: { gap: 22, size: 30, spacing: 10 }
};

/** Kecilin font sampai teksnya muat di maxWidth. */
export function fitFont(ctx, text, weight, size, minSize, maxWidth) {
    let current = size;
    ctx.font = `${weight} ${current}px Poppins`;
    while (current > minSize && ctx.measureText(text).width > maxWidth) {
        current -= 2;
        ctx.font = `${weight} ${current}px Poppins`;
    }
    return current;
}

/** Teks dengan jarak antar huruf (node-canvas belum dukung letterSpacing). */
export function drawSpaced(ctx, text, x, y, spacing, align = "left") {
    const chars = [...text];
    const total = chars.reduce((sum, c) => sum + ctx.measureText(c).width, 0) + spacing * (chars.length - 1);
    let cursor = align === "right" ? x - total : align === "center" ? x - total / 2 : x;
    ctx.textAlign = "left";
    for (const c of chars) {
        ctx.fillText(c, cursor, y);
        cursor += ctx.measureText(c).width + spacing;
    }
}

/**
 * Nama "font unik" (𝖛𝖊𝖎𝖓, 𝓿, ⓥ, ｖ) itu simbol Unicode yang nggak ada di
 * Poppins, jadi nggak kegambar. NFKC ngubahnya balik ke huruf biasa.
 */
export const plainText = text => String(text ?? "").normalize("NFKC");

/** Solid kalau cuma 1 warna, gradasi kalau lebih. */
export function paint(ctx, colors, x0, y0, x1, y1) {
    if (colors.length === 1) return colors[0];
    const gradient = ctx.createLinearGradient(x0, y0, x1, y1);
    colors.forEach((color, i) => gradient.addColorStop(i / (colors.length - 1), color));
    return gradient;
}

/** Polaroid avatar warna tier. `p` = posisi & ukuran (lihat LAYOUT.polaroid). */
export function drawPolaroid(ctx, avatar, username, tier, p = LAYOUT.polaroid) {

    const w = p.photo + p.side * 2;
    const h = p.photo + p.top + p.bottom;

    ctx.save();
    ctx.translate(p.x + w / 2, p.y + h / 2);
    ctx.rotate((p.rotateDeg * Math.PI) / 180);

    const left = -w / 2;
    const top = -h / 2;

    // Frame polaroid warna tier. Tier tinggi dapet cahaya, sisanya bayangan biasa.
    ctx.save();
    if (tier.glow) {
        ctx.shadowColor = tier.glow;
        ctx.shadowBlur = 34;
    } else {
        ctx.shadowColor = "rgba(0,0,0,0.30)";
        ctx.shadowBlur = 16;
        ctx.shadowOffsetY = 6;
    }
    ctx.fillStyle = paint(ctx, tier.frame ?? tier.colors, left, top, left + w, top + h);
    ctx.fillRect(left, top, w, h);
    ctx.restore();

    const photoX = left + p.side;
    const photoY = top + p.top;

    if (avatar) {
        ctx.drawImage(avatar, photoX, photoY, p.photo, p.photo);
    } else {
        ctx.fillStyle = INK;
        ctx.fillRect(photoX, photoY, p.photo, p.photo);
        ctx.fillStyle = "#F1EEE6";
        ctx.font = `bold ${Math.round(p.photo * 0.44)}px Poppins`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(String(username || "?").slice(0, 1).toUpperCase(), 0, photoY + p.photo / 2 + 6);
        ctx.textBaseline = "alphabetic";
    }

    ctx.strokeStyle = "rgba(0,0,0,0.18)";
    ctx.lineWidth = 2;
    ctx.strokeRect(photoX, photoY, p.photo, p.photo);

    // Nama tier di strip bawah polaroid.
    ctx.fillStyle = tier.caption;
    ctx.font = `600 ${p.captionSize ?? 22}px Poppins`;
    ctx.textBaseline = "middle";
    drawSpaced(ctx, tier.name, 0, photoY + p.photo + p.bottom / 2 + 1, 6, "center");
    ctx.textBaseline = "alphabetic";

    // Selotip di atas, biar kayak ditempel.
    ctx.save();
    ctx.translate(0, top + 2);
    ctx.rotate((7 * Math.PI) / 180);
    ctx.fillStyle = "rgba(214,199,163,0.78)";
    const tapeW = Math.round(p.photo * 0.57);
    const tapeH = Math.round(p.photo * 0.16);
    ctx.fillRect(-tapeW / 2, -tapeH / 2, tapeW, tapeH);
    ctx.restore();

    ctx.restore();

}

function drawLevelNumber(ctx, level, tier) {

    const lv = LAYOUT.level;
    const text = String(level);
    const size = fitFont(ctx, text, "bold", lv.size, 120, lv.maxWidth);
    const width = ctx.measureText(text).width;
    const top = lv.y - size * 0.72;

    ctx.textAlign = "right";

    // Warna terang di atas kertas cream gampang tenggelam → kasih garis gelap.
    if (tier.outline) {
        ctx.lineJoin = "round";
        ctx.strokeStyle = "rgba(31,29,26,0.9)";
        ctx.lineWidth = 6;
        ctx.strokeText(text, lv.right, lv.y);
    }

    ctx.save();
    if (tier.glow) {
        ctx.shadowColor = tier.glow;
        ctx.shadowBlur = 30;
    }
    ctx.fillStyle = paint(ctx, tier.colors, lv.right - width, top, lv.right, lv.y);
    ctx.fillText(text, lv.right, lv.y);
    ctx.restore();

    const label = LAYOUT.levelLabel;
    ctx.font = `600 ${label.size}px Poppins`;
    ctx.fillStyle = tier.label;
    drawSpaced(ctx, "LEVEL", lv.right, top - label.gap, label.spacing, "right");

    return width;

}

/**
 * Gambar seluruh banner. `background` dan `avatar` = gambar yang udah
 * dimuat (avatar boleh null → kotak dengan huruf depan nama).
 * @returns tier yang dipakai
 */
export function drawLevelUpCard(ctx, { background, avatar, username, level, bonus, roleName = null, mainRole = null }) {

    username = plainText(username);
    mainRole = mainRole && plainText(mainRole);
    roleName = roleName && plainText(roleName);

    const tier = getLevelUpTier(level);

    ctx.drawImage(background, 0, 0, WIDTH, HEIGHT);

    const levelWidth = drawLevelNumber(ctx, level, tier);

    drawPolaroid(ctx, avatar, username, tier);

    const textMaxWidth = LAYOUT.level.right - levelWidth - 50 - LAYOUT.name.x;

    // Role utama member, kecil di atas nama.
    if (mainRole) {
        const mr = LAYOUT.mainRole;
        ctx.font = `600 ${mr.size}px Poppins`;
        ctx.fillStyle = tier.label;
        drawSpaced(ctx, String(mainRole).toUpperCase(), mr.x, mr.y, mr.spacing);
    }

    const nm = LAYOUT.name;
    fitFont(ctx, username, "bold", nm.size, nm.minSize, textMaxWidth);
    ctx.fillStyle = INK;
    ctx.textAlign = "left";
    ctx.fillText(username, nm.x, nm.y);

    const sub = LAYOUT.subline;
    const base = `Level ${level - 1} → ${level}  ·  +${bonus.toLocaleString("en-US")} Shards`;
    let subText = roleName ? `${base}  ·  Role ${roleName}` : base;
    fitFont(ctx, subText, "600", sub.size, sub.minSize, textMaxWidth);

    // Nggak muat walau udah dikecilin → buang info role (masih ada di teks embed).
    if (ctx.measureText(subText).width > textMaxWidth) {
        subText = base;
        fitFont(ctx, subText, "600", sub.size, sub.minSize, textMaxWidth);
    }

    ctx.fillStyle = MUTED;
    ctx.fillText(subText, sub.x, sub.y);

    return tier;

}
