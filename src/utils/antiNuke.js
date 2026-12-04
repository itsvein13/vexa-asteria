import { AuditLogEvent, EmbedBuilder, PermissionFlagsBits, PermissionsBitField } from "discord.js";
import { ANTI_NUKE } from "../config/guard.js";
import { getModLogChannel } from "../database/modLogConfig.js";
import { getAutomodLogChannel } from "../database/automodConfig.js";
import { EMBED_FOOTER } from "../config/constants.js";
import COLORS from "../config/colors.js";
import safeSend from "./safeSend.js";

// Anti-nuke: pantau audit log. Akun yang hapus channel/role, ban/kick,
// atau bikin webhook kebanyakan dalam semenit → semua role-nya dicopot
// (bot baru: di-kick). Izin Administrator yang baru dikasih langsung
// dibalikin. Owner dapet DM, mod-log dapet laporan + ping High Council.

const KIND_BY_ACTION = {
    [AuditLogEvent.ChannelDelete]: "channelDelete",
    [AuditLogEvent.RoleDelete]: "roleDelete",
    [AuditLogEvent.MemberBanAdd]: "banKick",
    [AuditLogEvent.MemberKick]: "banKick",
    [AuditLogEvent.MemberPrune]: "banKick",
    [AuditLogEvent.WebhookCreate]: "webhookCreate"
};

const KIND_LABEL = {
    channelDelete: "hapus channel",
    roleDelete: "hapus role",
    banKick: "ban/kick member",
    webhookCreate: "bikin webhook"
};

const ADMIN = PermissionFlagsBits.Administrator;

// In-memory: sifatnya sesaat, restart = mulai ngitung dari nol.
// key `${guildId}:${executorId}` → { [kind]: [{ at, amount }] }
const actions = new Map();
// key yang sama → kapan terakhir ditindak
const handled = new Map();

/** Buat tes: kosongin hitungan. */
export function resetAntiNuke() {
    actions.clear();
    handled.clear();
}

/** Catet satu tindakan, balikin jumlah jenis itu dalam jendela 1 menit. */
export function recordAction(guildId, executorId, kind, amount = 1, now = Date.now()) {
    const key = `${guildId}:${executorId}`;
    const byKind = actions.get(key) ?? {};
    const list = (byKind[kind] ?? []).filter(a => now - a.at < ANTI_NUKE.windowMs);
    list.push({ at: now, amount });
    byKind[kind] = list;
    actions.set(key, byKind);
    return list.reduce((sum, a) => sum + a.amount, 0);
}

const hasAdmin = value => value != null && (BigInt(value) & ADMIN) === ADMIN;

/**
 * Izin Administrator baru dikasih? Balikin apa yang harus dibalikin,
 * atau null.
 */
export function detectAdminGrant(entry, guild) {

    if (entry.action === AuditLogEvent.RoleCreate || entry.action === AuditLogEvent.RoleUpdate) {
        const change = entry.changes?.find(c => c.key === "permissions");
        if (change && hasAdmin(change.new) && !hasAdmin(change.old)) {
            return { type: "role", roleId: entry.targetId, permissions: change.new };
        }
    }

    if (entry.action === AuditLogEvent.MemberRoleUpdate) {
        const added = entry.changes?.find(c => c.key === "$add")?.new ?? [];
        const roleIds = added
            .map(r => r.id)
            .filter(id => guild.roles.cache.get(id)?.permissions.has(ADMIN));
        if (roleIds.length) return { type: "member", memberId: entry.targetId, roleIds };
    }

    return null;

}

const fetchMember = (guild, userId) => guild.members.fetch(userId).catch(() => null);

/** Bot yang udah lama di server (mis. SYN_Voice) nggak dipantau. */
const isTrustedBot = (member, now) =>
    Boolean(member?.user.bot) && now - (member.joinedTimestamp ?? now) >= ANTI_NUKE.trustedBotAfterMs;

/** Copot semua role yang bisa dicopot; bot di-kick. */
async function neutralize(member, reason) {

    if (!member) return { ok: false, error: "pelakunya udah nggak ada di server" };

    if (member.user.bot) {
        if (!member.kickable) return { ok: false, error: "Vexa nggak bisa kick bot ini" };
        try {
            await member.kick(reason);
            return { ok: true, kicked: true };
        } catch (error) {
            return { ok: false, error: error.message };
        }
    }

    const roles = [...member.roles.cache.values()].filter(r => r.id !== member.guild.id && !r.managed);
    const removable = roles.filter(r => r.editable);
    const kept = roles.filter(r => !r.editable).map(r => r.id);

    if (!removable.length) return { ok: false, error: "nggak ada role yang bisa dicopot Vexa", kept };

    try {
        await member.roles.remove(removable, reason);
        return { ok: true, roles: removable.map(r => r.id), kept };
    } catch (error) {
        return { ok: false, error: error.message, kept };
    }

}

async function revertAdminGrant(guild, grant, reason) {

    try {

        if (grant.type === "role") {
            const role = guild.roles.cache.get(grant.roleId);
            if (!role) return { ok: false, error: "role-nya udah nggak ada" };
            if (!role.editable) return { ok: false, error: "role-nya di atas Vexa" };
            await role.setPermissions(new PermissionsBitField(BigInt(grant.permissions)).remove(ADMIN), reason);
            return { ok: true };
        }

        const member = await fetchMember(guild, grant.memberId);
        if (!member) return { ok: false, error: "member-nya udah nggak ada di server" };
        const roles = grant.roleIds.map(id => guild.roles.cache.get(id)).filter(r => r?.editable);
        if (!roles.length) return { ok: false, error: "role-nya di atas Vexa" };
        await member.roles.remove(roles, reason);
        return { ok: true };

    } catch (error) {
        return { ok: false, error: error.message };
    }

}

const who = (userId, member) => member
    ? `<@${userId}> (\`${member.user.tag}\`, \`${userId}\`)`
    : `<@${userId}> (\`${userId}\`)`;

const roleList = ids => ids.map(id => `<@&${id}>`).join(", ");

export function nukeEmbed({ executorId, member, kind, count, result }) {

    const lines = [
        `Pelaku: ${who(executorId, member)}`,
        `Tindakan: ${KIND_LABEL[kind]} ${count}x dalam 1 menit`
    ];

    if (result.ok && result.kicked) lines.push("Langkah Vexa: bot-nya di-kick.");
    else if (result.ok) lines.push(`Langkah Vexa: semua role dicopot (${roleList(result.roles)}).`);
    else lines.push(`Langkah Vexa: **gagal**, ${result.error}. Tolong cek manual secepatnya.`);

    if (result.kept?.length) lines.push(`Role yang nggak bisa dicopot Vexa: ${roleList(result.kept)}`);
    if (result.ok && !result.kicked) lines.push("", "-# Kalau ternyata salah tangkep, pasang lagi role di atas lewat Server Settings.");

    return new EmbedBuilder()
        .setColor(COLORS.danger)
        .setTitle("🚨 Anti-nuke: ada yang ngerusak server")
        .setDescription(lines.join("\n"))
        .setFooter(EMBED_FOOTER)
        .setTimestamp();

}

export function adminGrantEmbed({ executorId, member, grant, result }) {

    const target = grant.type === "role"
        ? `Role: <@&${grant.roleId}>`
        : `Ke: <@${grant.memberId}>, lewat role ${roleList(grant.roleIds)}`;

    const lines = [
        `Yang ngasih: ${who(executorId, member)}`,
        target,
        result.ok
            ? "Langkah Vexa: izin Administrator-nya dicabut lagi."
            : `Langkah Vexa: **gagal**, ${result.error}. Tolong cek manual secepatnya.`,
        "",
        "-# Kalau emang sengaja, minta owner yang ngasih."
    ];

    return new EmbedBuilder()
        .setColor(COLORS.gold)
        .setTitle("⚠️ Anti-nuke: izin Administrator dibalikin")
        .setDescription(lines.join("\n"))
        .setFooter(EMBED_FOOTER)
        .setTimestamp();

}

/** DM owner + mod-log (cadangan: channel log AutoMod) dengan ping High Council. */
async function sendAlert(guild, embed) {

    let dm = false;
    try {
        const owner = await fetchMember(guild, guild.ownerId);
        if (owner) {
            await owner.send({ embeds: [embed] });
            dm = true;
        }
    } catch (error) {
        console.warn(`⚠️ Anti-nuke: DM ke owner gagal (${error.message}).`);
    }

    const channelId = getModLogChannel(guild.id) ?? getAutomodLogChannel(guild.id);
    const channel = channelId ? guild.channels.cache.get(channelId) : null;
    const posted = channel
        ? await safeSend(channel, {
            content: `<@&${ANTI_NUKE.alertRoleId}>`,
            embeds: [embed],
            allowedMentions: { roles: [ANTI_NUKE.alertRoleId] }
        })
        : null;

    if (!dm && !posted) console.error("❌ Anti-nuke: laporan gagal dikirim ke DM owner maupun mod-log.");

    return { dm, posted: Boolean(posted) };

}

/**
 * Dipanggil tiap ada entri audit log baru.
 * @returns {Promise<"ignored"|"counted"|"handled"|"trusted"|"reverted"|"stripped"|"kicked"|"failed">}
 */
export async function handleAuditEntry(entry, guild, now = Date.now()) {

    const executorId = entry.executorId;
    if (!executorId || executorId === guild.ownerId || executorId === guild.client?.user?.id) return "ignored";

    const grant = detectAdminGrant(entry, guild);
    const kind = KIND_BY_ACTION[entry.action];
    if (!grant && !kind) return "ignored";

    if (grant) {
        const member = await fetchMember(guild, executorId);
        if (isTrustedBot(member, now)) return "trusted";
        const result = await revertAdminGrant(guild, grant, "Vexa Anti-nuke: izin Administrator dikasih bukan sama owner");
        await sendAlert(guild, adminGrantEmbed({ executorId, member, grant, result }));
        return result.ok ? "reverted" : "failed";
    }

    const amount = entry.action === AuditLogEvent.MemberPrune
        ? Math.max(1, Number(entry.extra?.removed) || 1)
        : 1;
    const count = recordAction(guild.id, executorId, kind, amount, now);
    if (count < ANTI_NUKE.limits[kind]) return "counted";

    // Ditandain sebelum await, biar entri barengan nggak nindak dua kali.
    const key = `${guild.id}:${executorId}`;
    if (now - (handled.get(key) ?? -Infinity) < ANTI_NUKE.handledCooldownMs) return "handled";
    handled.set(key, now);

    const member = await fetchMember(guild, executorId);
    if (isTrustedBot(member, now)) return "trusted";

    const result = await neutralize(member, `Vexa Anti-nuke: ${KIND_LABEL[kind]} ${count}x dalam 1 menit`);
    await sendAlert(guild, nukeEmbed({ executorId, member, kind, count, result }));

    if (!result.ok) return "failed";
    return result.kicked ? "kicked" : "stripped";

}
