import roles from "./roles.js";

// Alur member: welcome → #role-menu → #verify-here, plus kartu leave/ban/boost.
export const ONBOARDING = {
    // #welcome: kartu welcome, leave, sama ban.
    welcomeChannelId: "1265072143792738357",
    roleMenuChannelId: "1523949602070331402",
    verifyChannelId: "1523922453569474590",
    rulesChannelId: "1307877070306807829",
    // Channel announcement: kartu boost.
    boostChannelId: "1309675924417024100",
    reminderAfterMs: 24 * 60 * 60 * 1000,
    checkIntervalMs: 30 * 60 * 1000,
    // Member keluar: tunggu bentar, cek dulu di-ban atau nggak (yang di-ban dapet kartu ban).
    leaveBanCheckMs: 3000,
    // Kertas profile card; gagal dimuat → kartu polos warna kertas.
    backgroundPath: "src/assets/profile/profile-paper-bg.png",
    // Punya salah satu = udah verify (sama kayak MAIN_ROLES di guildMemberUpdate).
    verifiedRoles: [roles.WANDERER, roles.STREAMER, roles.VTUBER, roles.LADIES]
};

// Mode vakum owner (/vakum).
export const AWAY = {
    // roles.ADMIN = role "High Council" di server.
    contactRoleIds: [roles.ADMIN, roles.OVERLORD],
    replyCooldownMs: 12 * 60 * 60 * 1000,
    maxDaysAhead: 365
};

// Laporan mingguan ke DM owner, tiap Senin.
export const WEEKLY_REPORT = {
    hourWib: 9,
    checkIntervalMs: 10 * 60 * 1000
};
