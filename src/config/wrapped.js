// SYND1CATE Wrapped 2026. Semua waktu dalam ms UTC (WIB = UTC+7).
// Ambang persona di sini biar gampang disesuaiin abis history ditarik.

const DAY_MS = 24 * 60 * 60 * 1000;

export const WRAPPED = {
    year: 2026,
    channelId: "1577926138955567206",
    ownerId: "429791056083550208",  // cuma akun ini yang bisa /wrapped di channel mana aja
    announceChannelId: "1309675924417024100",

    opensAt: Date.UTC(2026, 11, 2, 17),   // 3 Des 2026 00.00 WIB (announcement keluar hari itu)
    closesAt: Date.UTC(2027, 0, 31, 17),  // 1 Feb 2027 00.00 WIB

    // Data tahunan: 1 Jan 2026 00.00 WIB sampe sebelum 1 Jan 2027 00.00 WIB.
    startMs: Date.UTC(2025, 11, 31, 17),
    endMs: Date.UTC(2026, 11, 31, 17),
    fromDay: Date.UTC(2026, 0, 1) / DAY_MS,
    toDay: Date.UTC(2027, 0, 1) / DAY_MS - 1,

    topYappers: 3,
    topPool: 25,            // kandidat yang dicek masih di server atau udah keluar
    topCacheMs: 10 * 60 * 1000,

    roastTimeoutMs: 10_000,
    roastMaxChars: 120,

    persona: {
        activeChats: 50,        // di bawah ini dianggap jarang chat
        nightHours: [0, 4],
        earlyHours: [5, 8],
        recruiterInvites: 3,
        spenderItems: 3,
        grinderStreak: 14,
        ogBeforeYear: 2025
    }
};

// Kalimat roast cadangan kalau AI gagal. {chats} udah termasuk kata "chat(s)".
export const FALLBACK_ROASTS = {
    "CERTIFIED YAPPER": "{chats} this year. Your keyboard wants a raise.",
    "NIGHT OWL": "Most active at {hour}. Sleep is free, bro.",
    "EARLY BIRD": "Up and yapping at {hour}. Who hurt you?",
    "RECRUITER": "Brought in {invites} people. Pyramid scheme energy.",
    "BIG SPENDER": "{items} items bought. Your Shards never stood a chance.",
    "DAILY GRINDER": "{streak}-day streak. Touch grass, then claim /daily.",
    "FRESH BLOOD": "New here and already on the list. Welcome in.",
    "LURKER": "{chats} all year. We know you're reading this.",
    "OG": "Here since {year}. Basically furniture at this point.",
    "THE REGULAR": "{chats}, zero drama. Suspiciously normal."
};
