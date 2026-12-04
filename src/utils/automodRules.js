import {
    AutoModerationActionType,
    AutoModerationRuleEventType,
    AutoModerationRuleTriggerType
} from "discord.js";
import { AUTOMOD_RULES } from "../config/guard.js";

// Filter AutoMod bawaan Discord yang dipasang Vexa (/automod-rules):
// link invite server lain, link scam, mention spam. Yang jalanin
// filternya Discord, Vexa cuma masang/update aturannya.

const INVITE_REGEX = "(?i)(?:discord(?:app)?\\.com/invite|discord\\.gg|dsc\\.gg)/[a-z0-9-]+";
const MAX_ALLOW_LIST = 100;
const REASON = "Vexa: /automod-rules";

export const SCAM_MESSAGE = "Pesan ini keblok karena mirip link scam. This message was blocked because it looks like a scam link.";

/** "[ 📢 ]・server-promo" → "server-promo" (hiasan di depan nama dibuang). */
export function plainChannelName(name) {
    const cleaned = String(name ?? "").replace(/^[^\p{L}\p{N}]+/u, "").trim();
    return (cleaned || "promo").slice(0, 30);
}

/** Pesan blok link invite (Discord maksimal 150 huruf). */
export function inviteMessage(channelName) {
    const name = plainChannelName(channelName);
    return `Link invite server lain cuma boleh di #${name}. Invite links to other servers only in #${name}.`;
}

/** Invite Synd1cate sendiri dikecualiin biar nggak ikut keblok. */
export function inviteAllowList(codes) {
    const list = [];
    for (const code of new Set(codes.filter(Boolean))) list.push(`discord.gg/${code}`, `discord.com/invite/${code}`);
    return list.slice(0, MAX_ALLOW_LIST);
}

const block = customMessage => ({
    type: AutoModerationActionType.BlockMessage,
    metadata: customMessage ? { customMessage } : {}
});
const alert = channelId => ({ type: AutoModerationActionType.SendAlertMessage, metadata: { channel: channelId } });
const timeout = seconds => ({ type: AutoModerationActionType.Timeout, metadata: { durationSeconds: seconds } });

export function inviteRule({ logChannelId, promoChannel, allowList, exemptRoles }) {
    return {
        name: AUTOMOD_RULES.inviteRuleName,
        eventType: AutoModerationRuleEventType.MessageSend,
        triggerType: AutoModerationRuleTriggerType.Keyword,
        triggerMetadata: { regexPatterns: [INVITE_REGEX], allowList },
        actions: [block(inviteMessage(promoChannel.name)), alert(logChannelId)],
        enabled: true,
        exemptRoles,
        exemptChannels: [promoChannel.id]
    };
}

export function scamRule({ logChannelId, exemptRoles }) {
    return {
        name: AUTOMOD_RULES.scamRuleName,
        eventType: AutoModerationRuleEventType.MessageSend,
        triggerType: AutoModerationRuleTriggerType.Keyword,
        triggerMetadata: { keywordFilter: AUTOMOD_RULES.scamKeywords },
        actions: [block(SCAM_MESSAGE), alert(logChannelId), timeout(AUTOMOD_RULES.scamTimeoutSec)],
        enabled: true,
        exemptRoles,
        exemptChannels: []
    };
}

export function mentionRule({ logChannelId, exemptRoles }) {
    return {
        name: AUTOMOD_RULES.mentionRuleName,
        eventType: AutoModerationRuleEventType.MessageSend,
        triggerType: AutoModerationRuleTriggerType.MentionSpam,
        triggerMetadata: {
            mentionTotalLimit: AUTOMOD_RULES.mentionLimit,
            mentionRaidProtectionEnabled: true
        },
        actions: [block(), alert(logChannelId), timeout(AUTOMOD_RULES.mentionTimeoutSec)],
        enabled: true,
        exemptRoles,
        exemptChannels: []
    };
}

async function inviteCodes(guild) {
    const codes = [];
    try {
        const invites = await guild.invites.fetch();
        codes.push(...invites.keys());
    } catch (error) {
        console.warn(`⚠️ AutoMod: invite server nggak bisa diambil (${error.message}).`);
    }
    if (guild.vanityURLCode) codes.push(guild.vanityURLCode);
    return codes;
}

/**
 * Bikin atau update tiga aturan. Aturan "Vexa: ..." dicari dari namanya;
 * mention spam cuma boleh satu per server, jadi yang udah ada di-edit
 * (namanya nggak diganti).
 * @returns {Promise<{ name: string, status: "created" | "updated" | "failed", error?: string }[]>}
 */
export async function applyAutomodRules(guild, { logChannelId, promoChannel }) {

    const existing = await guild.autoModerationRules.fetch();
    const exemptRoles = AUTOMOD_RULES.exemptRoleIds.filter(id => guild.roles.cache.has(id));
    const allowList = inviteAllowList(await inviteCodes(guild));

    const wanted = [
        {
            payload: inviteRule({ logChannelId, promoChannel, allowList, exemptRoles }),
            find: r => r.name === AUTOMOD_RULES.inviteRuleName
        },
        {
            payload: scamRule({ logChannelId, exemptRoles }),
            find: r => r.name === AUTOMOD_RULES.scamRuleName
        },
        {
            payload: mentionRule({ logChannelId, exemptRoles }),
            find: r => r.triggerType === AutoModerationRuleTriggerType.MentionSpam,
            keepName: true
        }
    ];

    const results = [];

    for (const { payload, find, keepName } of wanted) {

        const current = existing.find(find);

        try {
            if (current) {
                const { triggerType, eventType, ...changes } = payload;
                if (keepName) {
                    // Aturan bawaan server: nama + pengecualian yang udah ada dipertahanin.
                    delete changes.name;
                    delete changes.exemptChannels;
                    changes.exemptRoles = [...new Set([...(current.exemptRoles?.keys() ?? []), ...exemptRoles])];
                }
                await current.edit({ ...changes, reason: REASON });
                results.push({ name: current.name, status: "updated" });
            } else {
                await guild.autoModerationRules.create({ ...payload, reason: REASON });
                results.push({ name: payload.name, status: "created" });
            }
        } catch (error) {
            results.push({ name: current?.name ?? payload.name, status: "failed", error: error.message });
        }

    }

    return results;

}
