import { loadImage } from "canvas";
import { emojiCodes, emojiUrl } from "./levelUpDraw.js";

// Gambar emoji Twemoji buat profile card & banner level-up. Tiap emoji cuma
// diambil sekali dari CDN, abis itu disimpen di RAM selama bot nyala.
// Kalau gagal, nggak disimpen, jadi dicoba lagi pas render berikutnya.

const cache = new Map();

async function fetchEmoji(code) {
    const res = await fetch(emojiUrl(code), { signal: AbortSignal.timeout(5000) });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return loadImage(Buffer.from(await res.arrayBuffer()));
}

/** @returns {Promise<Map<string, import("canvas").Image>>} kode emoji → gambar */
export async function loadEmojis(...texts) {

    const images = new Map();

    await Promise.all(emojiCodes(...texts).map(async code => {

        if (!cache.has(code)) {
            cache.set(code, fetchEmoji(code).catch(error => {
                console.error(`⚠️ Emoji ${code} gagal diambil:`, error.message);
                cache.delete(code);
                return null;
            }));
        }

        const image = await cache.get(code);
        if (image) images.set(code, image);

    }));

    return images;

}
