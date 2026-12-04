import roles from "./roles.js";

// Penjaga server: anti-nuke (utils/antiNuke.js) sama filter AutoMod
// bawaan Discord yang dipasang lewat /automod-rules (utils/automodRules.js).

export const ANTI_NUKE = {
    // Jendela hitung per pelaku.
    windowMs: 60 * 1000,
    // Kelewat batas ini dalam satu jendela → pelakunya ditindak.
    limits: {
        channelDelete: 3,
        roleDelete: 3,
        banKick: 5,
        webhookCreate: 3
    },
    // Bot yang udah selama ini di server dianggap aman (mis. SYN_Voice yang hapus voice sementara).
    trustedBotAfterMs: 24 * 60 * 60 * 1000,
    // Pelaku yang udah ditindak nggak ditindak ulang selama ini.
    handledCooldownMs: 5 * 60 * 1000,
    // Diping di laporan mod-log. roles.ADMIN = High Council.
    alertRoleId: roles.ADMIN
};

export const AUTOMOD_RULES = {
    exemptRoleIds: [roles.OWNER, roles.ADMIN, roles.OVERLORD],
    inviteRuleName: "Vexa: link invite",
    scamRuleName: "Vexa: link scam",
    mentionRuleName: "Vexa: mention spam",
    mentionLimit: 5,
    mentionTimeoutSec: 10 * 60,
    scamTimeoutSec: 60 * 60,
    // Domain palsu yang mirip Discord/Steam. Wildcard * = boleh nempel huruf lain.
    scamKeywords: [
        "*dlscord*",
        "*discorcl*",
        "*disc0rd*",
        "*dicsord*",
        "*discrod*",
        "*discord-gift*",
        "*discordgift*",
        "*discord-nitro*",
        "*discordnitro*",
        "*nitro-gift*",
        "*free-nitro*",
        "*steamcommunlty*",
        "*steamcomunity*",
        "*steamcommunitly*",
        "*stearncommunity*",
        "*steancommunity*"
    ]
};
