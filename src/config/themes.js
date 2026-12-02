/**
 * Theme profile card. `tier` = nama tier di levelUpTiers.js yang warnanya
 * dipinjem buat card (polaroid, angka level, bar XP, kartu stats).
 * Nama tier di polaroid tetap tier level asli member, jadi rarity tetap jujur.
 *
 * 'default' = tanpa override (warna ikut level member).
 */
const THEMES = {

    default: {
        id: "default",
        name: "Asteria Cream",
        emoji: "🟣",
        tier: null
    },

    crimson: {
        id: "crimson",
        name: "Crimson Nebula",
        emoji: "🔴",
        tier: "CRIMSON"
    },

    emerald: {
        id: "emerald",
        name: "Emerald Void",
        emoji: "🟢",
        tier: "EMERALD"
    },

    golden: {
        id: "golden",
        name: "Golden Dynasty",
        emoji: "🟡",
        tier: "GOLD"
    }

};

export default THEMES;
