/**
 * Warna banner naik level, ganti tiap 10 level. Makin tinggi makin terang:
 * mulai dari grafit gelap, logam (perunggu, tembaga), batu permata,
 * sampai emas bercahaya dan prismatik di level 100+.
 *
 * colors  → isi frame polaroid + angka level (1 warna = solid, lebih = gradasi)
 * caption → warna tulisan nama tier di bagian bawah polaroid
 * label   → warna tulisan "LEVEL" di atas angka
 * glow    → cahaya di sekitar polaroid & angka (null = nggak ada)
 * outline → garis tipis gelap di angka, buat warna terang biar tetap kebaca
 */
const LEVEL_UP_TIERS = [
    { min: 0, name: "GRAPHITE", colors: ["#2B2824", "#4A453E"], caption: "#E9E4DA", label: "#4A453E", glow: null, outline: false },
    { min: 10, name: "BRONZE", colors: ["#6E4424", "#A8733F"], caption: "#F6E7D3", label: "#7A4E2A", glow: null, outline: false },
    { min: 20, name: "COPPER", colors: ["#9A4A22", "#D9804A"], caption: "#FFF1E6", label: "#A4532A", glow: null, outline: false },
    { min: 30, name: "CRIMSON", colors: ["#A61E1E", "#E8503F"], caption: "#FFECEA", label: "#B3261E", glow: null, outline: false },
    { min: 40, name: "ROSE", colors: ["#B0165A", "#F2689F"], caption: "#FFF0F6", label: "#C2185B", glow: "rgba(242,104,159,0.45)", outline: false },
    { min: 50, name: "AMETHYST", colors: ["#5B21B6", "#B197FC"], caption: "#F5F0FF", label: "#6D28D9", glow: "rgba(177,151,252,0.55)", outline: false },
    { min: 60, name: "SAPPHIRE", colors: ["#1E40AF", "#6CB2FF"], caption: "#EFF6FF", label: "#1D4ED8", glow: "rgba(108,178,255,0.55)", outline: false },
    { min: 70, name: "EMERALD", colors: ["#03684B", "#3FE0A5"], caption: "#ECFDF5", label: "#047857", glow: "rgba(63,224,165,0.55)", outline: false },
    { min: 80, name: "GOLD", colors: ["#B7791F", "#F6C343", "#FFE69A"], caption: "#3A2A05", label: "#9A6A12", glow: "rgba(246,195,67,0.75)", outline: true },
    { min: 90, name: "RADIANT", colors: ["#F59E0B", "#FDE68A", "#FFFDF4"], caption: "#5A3E00", label: "#B7791F", glow: "rgba(255,214,102,0.95)", outline: true },
    { min: 100, name: "PRISMATIC", colors: ["#22D3EE", "#A855F7", "#F472B6", "#FBBF24"], caption: "#FFFFFF", label: "#7C3AED", glow: "rgba(236,132,255,0.8)", outline: true }
];

export function getLevelUpTier(level) {
    return [...LEVEL_UP_TIERS].reverse().find(t => level >= t.min) ?? LEVEL_UP_TIERS[0];
}

export default LEVEL_UP_TIERS;
