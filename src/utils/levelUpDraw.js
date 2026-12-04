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
    while (current > minSize && measureRich(ctx, text) > maxWidth) {
        current -= 2;
        ctx.font = `${weight} ${current}px Poppins`;
    }
    return current;
}

// ── Emoji ────────────────────────────────────────────────────────────
// node-canvas nggak bisa gambar emoji warna, jadi tiap emoji digambar
// pake gambar Twemoji (gaya emoji Discord, lisensi CC-BY 4.0,
// github.com/jdecked/twemoji). Gambarnya di-load duluan lewat
// utils/emojiImages.js, terus dikasih ke sini sebagai Map kode → gambar.

const EMOJI_RE = /\p{Regional_Indicator}{2}|\p{Extended_Pictographic}(?:\p{Emoji_Modifier}|️|‍\p{Extended_Pictographic}️?)*|⛧/gu;

export const emojiUrl = code => `https://cdn.jsdelivr.net/gh/jdecked/twemoji@15.1.0/assets/72x72/${code}.png`;

/** Nama file Twemoji: kode hex, FE0F dibuang kalau bukan rangkaian ZWJ. */
function emojiCode(emoji) {
    const raw = emoji.includes("‍") ? emoji : emoji.replace(/️/g, "");
    return [...raw].map(c => c.codePointAt(0).toString(16)).join("-");
}

/** ⛧ bukan emoji (nggak ada di Twemoji), jadi digambar manual: bintang terbalik. */
function drawPentagram(ctx, x, y, size) {
    const cx = x + size / 2;
    const cy = y + size / 2;
    const r = size * 0.46;
    ctx.save();
    ctx.beginPath();
    for (let i = 0; i < 5; i++) {
        const a = Math.PI / 2 + (i * 4 * Math.PI) / 5;
        ctx.lineTo(cx + r * Math.cos(a), cy + r * Math.sin(a));
    }
    ctx.closePath();
    ctx.strokeStyle = ctx.fillStyle;
    ctx.lineWidth = Math.max(1.5, size * 0.08);
    ctx.lineJoin = "round";
    ctx.stroke();
    ctx.restore();
}

const DRAWN = { "26e7": drawPentagram };

function splitEmoji(text) {
    const parts = [];
    let last = 0;
    for (const m of text.matchAll(EMOJI_RE)) {
        if (m.index > last) parts.push({ text: text.slice(last, m.index) });
        parts.push({ emoji: m[0], code: emojiCode(m[0]) });
        last = m.index + m[0].length;
    }
    if (last < text.length) parts.push({ text: text.slice(last) });
    return parts;
}

/** Kode emoji di teks-teks ini yang butuh gambar Twemoji. */
export function emojiCodes(...texts) {
    const codes = new Set();
    for (const text of texts) {
        for (const part of splitEmoji(String(text ?? ""))) {
            if (part.code && !DRAWN[part.code]) codes.add(part.code);
        }
    }
    return [...codes];
}

const fontSize = ctx => Number(/(\d+(?:\.\d+)?)px/.exec(ctx.font)?.[1] ?? 16);

/** Potongan yang digambar satu-satu: teks biasa (per huruf kalau ada spacing) atau emoji. */
function units(ctx, text, spacing) {
    const emojiWidth = fontSize(ctx) * 1.15;
    return splitEmoji(String(text)).flatMap(part => part.code
        ? [{ ...part, width: emojiWidth }]
        : (spacing ? [...part.text] : [part.text]).map(t => ({ text: t, width: ctx.measureText(t).width })));
}

const totalWidth = (list, spacing) => list.reduce((sum, u) => sum + u.width, 0) + spacing * Math.max(0, list.length - 1);

/** Lebar teks, emoji ikut dihitung. */
export function measureRich(ctx, text, spacing = 0) {
    return totalWidth(units(ctx, text, spacing), spacing);
}

// Dipecah per grapheme biar emoji nggak kebelah.
export const graphemes = text => [...new Intl.Segmenter().segment(text)].map(s => s.segment);

/** Potong pake "…" kalau lebih dari maxWidth (pake font yang lagi aktif). */
export function truncate(ctx, text, maxWidth) {
    if (measureRich(ctx, text) <= maxWidth) return text;
    const chars = graphemes(text);
    while (chars.length > 1 && measureRich(ctx, `${chars.join("").trimEnd()}…`) > maxWidth) chars.pop();
    return `${chars.join("").trimEnd()}…`;
}

/** Kecilin font dulu; kalau di ukuran minimum masih kepanjangan, potong pake "…". */
export function fitText(ctx, text, weight, size, minSize, maxWidth) {
    fitFont(ctx, text, weight, size, minSize, maxWidth);
    return truncate(ctx, text, maxWidth);
}

/** fillText yang bisa gambar emoji. Emoji yang gambarnya nggak ada jatuh ke fillText biasa. */
export function drawRich(ctx, text, x, y, { spacing = 0, align = "left", emojis = null } = {}) {
    const list = units(ctx, text, spacing);
    const size = fontSize(ctx);
    let cursor = x;
    if (align === "right") cursor -= totalWidth(list, spacing);
    if (align === "center") cursor -= totalWidth(list, spacing) / 2;
    ctx.textAlign = "left";
    for (const u of list) {
        if (!u.code) {
            ctx.fillText(u.text, cursor, y);
        } else {
            const left = cursor + (u.width - size) / 2;
            const top = y - size * 0.82;
            const image = emojis?.get(u.code);
            if (DRAWN[u.code]) DRAWN[u.code](ctx, left, top, size);
            else if (image) ctx.drawImage(image, left, top, size, size);
            else ctx.fillText(u.emoji, cursor, y);
        }
        cursor += u.width + spacing;
    }
}

/** Teks dengan jarak antar huruf (node-canvas belum dukung letterSpacing). */
export function drawSpaced(ctx, text, x, y, spacing, align = "left", emojis = null) {
    drawRich(ctx, text, x, y, { spacing, align, emojis });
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
        // Huruf/angka pertama, biar nama yang diawali emoji nggak jadi kotak rusak.
        const initial = String(username ?? "").match(/[\p{L}\p{N}]/u)?.[0] ?? "?";
        ctx.fillText(initial.toUpperCase(), 0, photoY + p.photo / 2 + 6);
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
export function drawLevelUpCard(ctx, { background, avatar, username, level, bonus, roleName = null, mainRole = null, emojis = null }) {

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
        drawSpaced(ctx, String(mainRole).toUpperCase(), mr.x, mr.y, mr.spacing, "left", emojis);
    }

    const nm = LAYOUT.name;
    fitFont(ctx, username, "bold", nm.size, nm.minSize, textMaxWidth);
    ctx.fillStyle = INK;
    drawRich(ctx, username, nm.x, nm.y, { emojis });

    const sub = LAYOUT.subline;
    const base = `Level ${level - 1} → ${level}  ·  +${bonus.toLocaleString("en-US")} Shards`;
    let subText = roleName ? `${base}  ·  Role ${roleName}` : base;
    fitFont(ctx, subText, "600", sub.size, sub.minSize, textMaxWidth);

    // Nggak muat walau udah dikecilin → buang info role (masih ada di teks embed).
    if (measureRich(ctx, subText) > textMaxWidth) {
        subText = base;
        fitFont(ctx, subText, "600", sub.size, sub.minSize, textMaxWidth);
    }

    ctx.fillStyle = MUTED;
    drawRich(ctx, subText, sub.x, sub.y, { emojis });

    return tier;

}
