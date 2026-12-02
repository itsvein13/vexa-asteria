import ROLES from "./roles.js";

/**
 * Profile card spesial buat staff. Dicek urut dari atas: role pertama
 * yang dipegang member yang dipakai. Nimpa warna tier level & tema shop.
 *
 * tier  → bentuknya sama kayak levelUpTiers.js, plus `frame` (warna
 *         frame polaroid kalau beda dari angka level / bar XP)
 * seal  → segel emas bermahkota di pojok polaroid
 * foil  → bingkai emas di pinggir card
 * stamp → cap tinta di pojok polaroid
 */
const PROFILE_SPECIALS = [
    {
        id: "owner",
        roles: [ROLES.OWNER],
        tier: {
            name: "OWNER",
            colors: ["#8A6212", "#E9C46A", "#FFF3C4", "#C9971C"],
            frame: ["#141210", "#2E2A24"],
            caption: "#E9C46A",
            label: "#9A6B12",
            glow: "rgba(233,196,106,0.85)",
            outline: true
        },
        seal: true,
        foil: true
    },
    {
        id: "admin",
        roles: [ROLES.OVERLORD, ROLES.ADMIN],
        tier: {
            name: "ADMIN",
            colors: ["#3F4652", "#8A94A3"],
            frame: ["#3A404A", "#646D7A"],
            caption: "#E5E7EB",
            label: "#4B5563",
            glow: null,
            outline: false
        },
        stamp: { text: "STAFF", color: "#B3261E" }
    }
];

export function getProfileSpecial(member) {
    const roles = member?.roles?.cache;
    return PROFILE_SPECIALS.find(s => s.roles.some(id => roles?.has(id))) ?? null;
}

export default PROFILE_SPECIALS;
