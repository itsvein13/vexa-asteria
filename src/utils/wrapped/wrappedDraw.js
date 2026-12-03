import { INK, MUTED, drawPolaroid, drawRich, drawSpaced, fitFont, measureRich, paint, plainText } from "../levelUpDraw.js";

// Kartu Wrapped 1080x1350 (layout "C. Poster" di atas background user).
// Murni Canvas 2D, dipake bareng bot (node-canvas) sama halaman preview.
// Posisi dalam pixel, y = baseline teks.

export const WIDTH = 1080;
export const HEIGHT = 1350;

const TEXT_X = 494;
const TEXT_MAX = 526;
const POLAROID = { x: 84, y: 268, photo: 320, side: 16, top: 16, bottom: 72, rotateDeg: -4, captionSize: 26 };
const PERSONA = { x: 488, lastY: 598, size: 96, minSize: 64, labelGap: 98 };
const TILE = { x: 128, y: 768, stepX: 296, stepY: 152, w: 276, h: 132, valueMax: 228 };
const ROAST = { x: 130, y: 1192, lineHeight: 50, maxWidth: 600, size: 38, minSize: 30 };

function label(ctx, text, x, y, size, spacing, color = MUTED) {
    ctx.font = `600 ${size}px Poppins`;
    ctx.fillStyle = color;
    drawSpaced(ctx, text, x, y, spacing);
}

// Dipecah per grapheme biar emoji nggak kebelah.
const graphemes = text => [...new Intl.Segmenter().segment(text)].map(s => s.segment);

/** Potong pake "…" kalau lebih dari maxWidth (pake font yang lagi aktif). */
function truncate(ctx, text, maxWidth) {
    if (measureRich(ctx, text) <= maxWidth) return text;
    const chars = graphemes(text);
    while (chars.length > 1 && measureRich(ctx, `${chars.join("").trimEnd()}…`) > maxWidth) chars.pop();
    return `${chars.join("").trimEnd()}…`;
}

/** Kecilin font dulu; kalau di ukuran minimum masih kepanjangan, potong pake "…". */
function fitText(ctx, text, weight, size, minSize, maxWidth) {
    fitFont(ctx, text, weight, size, minSize, maxWidth);
    return truncate(ctx, text, maxWidth);
}

// Pemisah yang enak buat mecah nama channel jadi 2 baris.
const BREAK_AFTER = /[\s\-_・|｜」』】)\]]/u;

/** Isi baris 1 sepenuh mungkin, terus mundur ke pemisah terakhir kalau ada. */
function splitTwo(ctx, text, maxWidth) {
    const chars = graphemes(text);
    let cut = 1;
    while (cut < chars.length && measureRich(ctx, chars.slice(0, cut + 1).join("")) <= maxWidth) cut++;
    for (let i = cut; i >= 2; i--) {
        if (BREAK_AFTER.test(chars[i - 1])) {
            cut = i;
            break;
        }
    }
    return [chars.slice(0, cut).join("").trimEnd(), chars.slice(cut).join("").trimStart()];
}

/**
 * Isi kotak angka: 1 baris (42 → 26px). Kalau nggak muat, 2 baris
 * (26 → 18px) biar nama channel tetep utuh. Baru kalau di 18px baris
 * ke-2 masih kepanjangan, dipotong "…".
 */
export function layoutTileValue(ctx, value) {
    const text = plainText(value);
    const single = fitFont(ctx, text, "bold", 42, 26, TILE.valueMax);
    if (measureRich(ctx, text) <= TILE.valueMax) return { size: single, lines: [text] };

    for (let size = 26; ; size -= 2) {
        ctx.font = `bold ${size}px Poppins`;
        const [first, rest] = splitTwo(ctx, text, TILE.valueMax);
        if (measureRich(ctx, rest) <= TILE.valueMax || size <= 18) {
            return { size, lines: [first, truncate(ctx, rest, TILE.valueMax)] };
        }
    }
}

/** Pecah teks per kata biar tiap baris muat maxWidth (pake font yang lagi aktif). */
export function wrapLines(ctx, text, maxWidth) {
    const lines = [];
    let line = "";
    for (const word of String(text).split(/\s+/).filter(Boolean)) {
        const next = line ? `${line} ${word}` : word;
        if (line && measureRich(ctx, next) > maxWidth) {
            lines.push(line);
            line = word;
        } else {
            line = next;
        }
    }
    if (line) lines.push(line);
    return lines;
}

// Persona maks 2 baris (dibelah per kata), baris terakhir selalu di lastY.
function drawPersona(ctx, persona, tier) {

    const words = persona.split(" ");
    const half = Math.ceil(words.length / 2);
    const lines = words.length > 1 ? [words.slice(0, half).join(" "), words.slice(half).join(" ")] : words;

    ctx.font = `bold ${PERSONA.size}px Poppins`;
    const widest = lines.reduce((a, b) => (measureRich(ctx, a) >= measureRich(ctx, b) ? a : b));
    const size = fitFont(ctx, widest, "bold", PERSONA.size, PERSONA.minSize, TEXT_MAX);
    const firstY = PERSONA.lastY - size * (lines.length - 1);

    label(ctx, "YOUR 2026 PERSONA", TEXT_X, firstY - PERSONA.labelGap, 22, 6);

    ctx.font = `bold ${size}px Poppins`;
    ctx.textAlign = "left";

    // Warna tier terang (emas, prismatik) dikasih garis gelap biar kebaca di kertas.
    if (tier.outline) {
        ctx.lineJoin = "round";
        ctx.strokeStyle = "rgba(31,29,26,0.9)";
        ctx.lineWidth = 6;
        lines.forEach((line, i) => ctx.strokeText(line, PERSONA.x, firstY + i * size));
    }

    ctx.fillStyle = paint(ctx, tier.colors, PERSONA.x, firstY - size, PERSONA.x + TEXT_MAX, PERSONA.lastY);
    lines.forEach((line, i) => ctx.fillText(line, PERSONA.x, firstY + i * size));

}

function drawTiles(ctx, tiles, emojis) {
    tiles.forEach(([name, value], i) => {
        const x = TILE.x + (i % 3) * TILE.stepX;
        const y = TILE.y + Math.floor(i / 3) * TILE.stepY;
        ctx.fillStyle = "rgba(246,243,236,0.94)";
        ctx.fillRect(x, y, TILE.w, TILE.h);
        ctx.fillStyle = INK;
        ctx.fillRect(x, y, 6, TILE.h);
        label(ctx, name, x + 26, y + 48, 17, 5);
        const { size, lines } = layoutTileValue(ctx, value);
        const baselines = lines.length === 1 ? [y + 102] : [y + 86, y + 116];
        ctx.font = `bold ${size}px Poppins`;
        ctx.fillStyle = INK;
        lines.forEach((line, n) => drawRich(ctx, line, x + 24, baselines[n], { emojis }));
    });
}

// Buang kata dari belakang sampe "…" + kutip tutup muat.
function ellipsize(ctx, line, maxWidth) {
    const words = line.split(" ");
    while (words.length > 1 && measureRich(ctx, `${words.join(" ")}…"`) > maxWidth) words.pop();
    return `${words.join(" ")}…"`;
}

// Roast maks 2 baris: kecilin per 2px sampe minSize, kalau masih lebih baris ke-2 dipotong.
function drawRoast(ctx, roast, emojis) {
    const text = `"${roast}"`;
    let size = ROAST.size;
    let lines;
    for (;;) {
        ctx.font = `600 ${size}px Poppins`;
        lines = wrapLines(ctx, text, ROAST.maxWidth);
        if (lines.length <= 2 || size <= ROAST.minSize) break;
        size -= 2;
    }
    if (lines.length > 2) lines = [lines[0], ellipsize(ctx, lines[1], ROAST.maxWidth)];
    ctx.fillStyle = INK;
    lines.forEach((line, i) => drawRich(ctx, line, ROAST.x, ROAST.y + i * ROAST.lineHeight, { emojis }));
}

export function drawWrappedCard(ctx, d) {

    ctx.drawImage(d.background, 0, 0, WIDTH, HEIGHT);
    label(ctx, "SYND1CATE WRAPPED 2026", 84, 222, 24, 6, INK);

    const name = plainText(d.displayName);
    drawPolaroid(ctx, d.avatar, name, d.tier, POLAROID);
    drawPersona(ctx, d.persona, d.tier);

    const shownName = fitText(ctx, name, "bold", 48, 30, TEXT_MAX);
    ctx.fillStyle = INK;
    drawRich(ctx, shownName, TEXT_X, 668, { emojis: d.emojis });

    const sub = fitText(ctx, `@${d.username}  ·  Rank #${d.rank.toLocaleString("en-US")}`, "600", 28, 20, TEXT_MAX);
    ctx.fillStyle = MUTED;
    drawRich(ctx, sub, TEXT_X, 710);

    drawTiles(ctx, d.tiles, d.emojis);

    label(ctx, "VEXA SAYS", 130, 1140, 20, 5);
    drawRoast(ctx, d.roast, d.emojis);

}
