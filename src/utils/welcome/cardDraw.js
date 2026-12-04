import { INK, MUTED, drawRich, measureRich, truncate, plainText, graphemes } from "../levelUpDraw.js";

// Kartu member 1600x900 di atas kertas profile card: welcome, leave, ban,
// boost. Murni Canvas 2D tanpa modul Node, jadi bisa dipake bot
// (node-canvas) dan halaman preview di browser.

export const WIDTH = 1600;
export const HEIGHT = 900;

/** Font kartu: Poppins, sama kayak profile card (didaftarin di registerFonts.js). */
export const FONTS = {
    title: { family: "Poppins", weight: "bold" },
    body: { family: "Poppins", weight: "600" }
};

const font = (face, size) => `${face.weight} ${size}px ${face.family}`;

const FAINT = "rgba(92,85,72,0.75)";
const PAPER = "#E8E4DA";
const AVATAR = { x: 800, y: 270, r: 136, ring: 8 };

// Area tulisan di tengah, confetti nggak boleh masuk sini.
const CLEAR = { x0: 340, x1: 1260, y0: 100, y1: 800 };

export const KINDS = {
    welcome: {
        title: "WELCOME",
        tagline: "ANOTHER WANDERER RISES.",
        stamp: "NEW MEMBER",
        accent: "#D2452F",
        highlight: "rgba(224,165,38,0.45)",
        confetti: ["#D2452F", "#E0A526", "#2D7D7A", "#E46C9A", "#1F1D1A"],
        gray: false
    },
    leave: {
        title: "GOODBYE",
        tagline: "SAFE TRAVELS, WANDERER.",
        stamp: "CHECKED OUT",
        accent: "#5D6B7E",
        highlight: "rgba(93,107,126,0.22)",
        confetti: null,
        gray: true
    },
    ban: {
        title: "BANNED",
        tagline: "THE SYNDICATE HAS SPOKEN.",
        stamp: "BANNED",
        accent: "#B3261E",
        highlight: "rgba(179,38,30,0.2)",
        confetti: null,
        gray: true
    },
    boost: {
        title: "BOOSTED",
        tagline: "THANK YOU FOR POWERING THE SYNDICATE.",
        stamp: "BOOSTER",
        accent: "#C04FD0",
        highlight: "rgba(244,127,255,0.38)",
        confetti: ["#F47FFF", "#9B59B6", "#E0A526", "#5865F2", "#1F1D1A"],
        gray: false
    }
};

/** Angka acak yang sama tiap seed (mulberry32), biar confetti tiap member beda tapi bisa dites. */
function seededRandom(seed) {
    let a = 0;
    for (const ch of String(seed)) a = (Math.imul(a, 31) + ch.charCodeAt(0)) | 0;
    return () => {
        a = (a + 0x6D2B79F5) | 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

/** Gambar cover-fit: penuhin kanvas, kelebihan dipotong di tengah. */
function drawCover(ctx, image) {
    const scale = Math.max(WIDTH / image.width, HEIGHT / image.height);
    const w = image.width * scale;
    const h = image.height * scale;
    ctx.drawImage(image, (WIDTH - w) / 2, (HEIGHT - h) / 2, w, h);
}

function drawBackground(ctx, background) {
    ctx.fillStyle = PAPER;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    if (background) drawCover(ctx, background);
}

const inClearArea = (x, y) => x > CLEAR.x0 && x < CLEAR.x1 && y > CLEAR.y0 && y < CLEAR.y1;

function drawStreamer(ctx, color, rand, x, y) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rand() * Math.PI * 2);
    ctx.strokeStyle = color;
    ctx.lineWidth = 6;
    ctx.lineCap = "round";
    ctx.beginPath();
    const length = 80 + rand() * 60;
    const amp = 9 + rand() * 6;
    for (let t = 0; t <= length; t += 4) ctx.lineTo(t, Math.sin(t / 13) * amp);
    ctx.stroke();
    ctx.restore();
}

function drawConfetti(ctx, colors, rand) {
    const pick = () => colors[Math.floor(rand() * colors.length)];
    let pieces = 0;
    let streamers = 0;

    for (let tries = 0; tries < 3000 && (pieces < 120 || streamers < 9); tries++) {
        const x = rand() * WIDTH;
        const y = rand() * HEIGHT;
        if (inClearArea(x, y)) continue;

        if (streamers < 9 && rand() < 0.1) {
            streamers++;
            drawStreamer(ctx, pick(), rand, x, y);
            continue;
        }
        if (pieces >= 120) continue;
        pieces++;

        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(rand() * Math.PI);
        ctx.globalAlpha = 0.8 + rand() * 0.2;
        ctx.fillStyle = pick();
        const shape = rand();
        if (shape < 0.6) {
            const w = 14 + rand() * 20;
            ctx.fillRect(-w / 2, -4.5, w, 9);
        } else if (shape < 0.85) {
            ctx.beginPath();
            ctx.arc(0, 0, 4.5 + rand() * 5, 0, Math.PI * 2);
            ctx.fill();
        } else {
            ctx.beginPath();
            ctx.moveTo(0, -9);
            ctx.lineTo(8, 7);
            ctx.lineTo(-8, 7);
            ctx.closePath();
            ctx.fill();
        }
        ctx.restore();
    }
}

function drawAvatar(ctx, avatar, name, gray, fonts) {
    const { x, y, r, ring } = AVATAR;
    ctx.beginPath();
    ctx.arc(x, y, r + ring, 0, Math.PI * 2);
    ctx.fillStyle = INK;
    ctx.fill();

    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.clip();
    if (avatar) {
        ctx.drawImage(avatar, x - r, y - r, r * 2, r * 2);
    } else {
        // Avatar gagal dimuat: lingkaran gelap + huruf depan nama.
        ctx.fillStyle = "#3A3631";
        ctx.fillRect(x - r, y - r, r * 2, r * 2);
        ctx.fillStyle = PAPER;
        ctx.font = font(fonts.title, 116);
        ctx.textAlign = "center";
        ctx.fillText((graphemes(name)[0] ?? "?").toUpperCase(), x, y + 42);
    }
    if (gray) {
        // Leave & ban: foto jadi hitam putih, agak pudar.
        ctx.globalCompositeOperation = "saturation";
        ctx.fillStyle = "#808080";
        ctx.fillRect(x - r, y - r, r * 2, r * 2);
        ctx.globalCompositeOperation = "source-over";
        ctx.fillStyle = "rgba(232,228,218,0.2)";
        ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
    ctx.restore();
}

/** Cap tinta miring, pinggirnya dobel, ada bintik kertas biar kayak cap beneran. */
function drawStamp(ctx, text, color, face, rand, { x, y, angle, size }) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.font = font(face, size);
    const w = ctx.measureText(text).width + size * 1.1;
    const h = size * 1.7;

    ctx.globalAlpha = 0.88;
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(4, size * 0.13);
    ctx.strokeRect(-w / 2, -h / 2, w, h);
    ctx.lineWidth = Math.max(2, size * 0.05);
    const inset = size * 0.22;
    ctx.strokeRect(-w / 2 + inset, -h / 2 + inset, w - inset * 2, h - inset * 2);

    ctx.fillStyle = color;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, 0, size * 0.04);
    ctx.textBaseline = "alphabetic";

    ctx.globalAlpha = 0.6;
    ctx.fillStyle = PAPER;
    for (let i = 0; i < Math.round(w * h / 900); i++) {
        ctx.beginPath();
        ctx.arc((rand() - 0.5) * w, (rand() - 0.5) * h, 0.8 + rand() * 2, 0, Math.PI * 2);
        ctx.fill();
    }
    ctx.restore();
}

/** Kecilin font sampai muat; di ukuran minimum masih kepanjangan → "…". */
function fitFace(ctx, text, face, size, minSize, maxWidth) {
    let current = size;
    ctx.font = font(face, current);
    while (current > minSize && measureRich(ctx, text) > maxWidth) {
        current -= 2;
        ctx.font = font(face, current);
    }
    return { text: truncate(ctx, text, maxWidth), size: current };
}

/** Teks dengan jarak antar huruf (node-canvas belum dukung letterSpacing). */
function spaced(ctx, text, x, y, spacing) {
    drawRich(ctx, text, x, y, { spacing, align: "center" });
}

/**
 * Gambar satu kartu member.
 * @param kind   "welcome" | "leave" | "ban" | "boost"
 * @param footer baris paling bawah, mis. "MEMBER #516"
 * @param seed   buat posisi confetti & bintik cap (biasanya ID member)
 */
export function drawMemberCard(ctx, kind, { background = null, avatar = null, username, footer = "", seed = username, emojis = null, fonts = FONTS }) {
    const k = KINDS[kind];
    if (!k) throw new Error(`Jenis kartu nggak dikenal: ${kind}`);

    const name = plainText(username).trim() || "member";
    const rand = seededRandom(`${kind}:${seed ?? name}`);
    const cx = WIDTH / 2;

    drawBackground(ctx, background);
    if (k.confetti) drawConfetti(ctx, k.confetti, rand);
    drawAvatar(ctx, avatar, name, k.gray, fonts);

    const stamp = kind === "ban"
        ? { x: cx, y: AVATAR.y + 10, angle: -0.24, size: 66 }
        : { x: 1060, y: 372, angle: -0.2, size: 34 };
    drawStamp(ctx, k.stamp, k.accent, fonts.title, rand, stamp);

    // Judul: bayangan warna aksen digeser dikit, kayak cetakan sablon.
    ctx.font = font(fonts.title, 120);
    ctx.fillStyle = k.accent;
    spaced(ctx, k.title, cx + 6, 566, 10);
    ctx.fillStyle = INK;
    spaced(ctx, k.title, cx, 560, 10);

    // Nama di atas coretan stabilo.
    const fit = fitFace(ctx, name, fonts.body, 60, 34, 1100);
    const nameWidth = measureRich(ctx, fit.text);
    const nameY = 648;
    ctx.save();
    ctx.translate(cx, nameY - fit.size * 0.2);
    ctx.rotate(-0.012);
    ctx.fillStyle = k.highlight;
    ctx.fillRect(-nameWidth / 2 - 20, -fit.size * 0.28, nameWidth + 40, fit.size * 0.56);
    ctx.restore();
    ctx.fillStyle = INK;
    drawRich(ctx, fit.text, cx, nameY, { align: "center", emojis });

    ctx.fillStyle = MUTED;
    ctx.font = font(fonts.body, 28);
    spaced(ctx, k.tagline, cx, 712, 4);

    if (footer) {
        ctx.fillStyle = FAINT;
        ctx.font = font(fonts.body, 22);
        spaced(ctx, footer, cx, 764, 4);
    }
}
