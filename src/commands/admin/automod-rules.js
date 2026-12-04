import {
    SlashCommandBuilder,
    ChannelType,
    PermissionFlagsBits,
    MessageFlags
} from "discord.js";
import { getAutomodLogChannel } from "../../database/automodConfig.js";
import { applyAutomodRules } from "../../utils/automodRules.js";

// Pasang/update filter AutoMod bawaan Discord: link invite server lain,
// link scam, mention spam. Aman dijalanin ulang.

const STATUS = { created: "dibikin", updated: "diupdate" };

const NEEDED = [
    [PermissionFlagsBits.ManageGuild, "Manage Server"],
    [PermissionFlagsBits.ModerateMembers, "Timeout Members"]
];

export default {

    data: new SlashCommandBuilder()
        .setName("automod-rules")
        .setDescription("Install or update Discord AutoMod filters: invite links, scam links, mention spam.")
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
        .addChannelOption(option =>
            option
                .setName("promo")
                .setDescription("Channel where members may post invite links (e.g. #server-promo).")
                .addChannelTypes(ChannelType.GuildText)
                .setRequired(true)
        ),

    async execute(interaction) {

        const guild = interaction.guild;
        const logChannelId = getAutomodLogChannel(guild.id);

        if (!logChannelId) {
            return interaction.reply({
                content: "⚠️ Set dulu channel log AutoMod pake `/automod-setup`, laporannya dikirim ke situ.",
                flags: MessageFlags.Ephemeral
            });
        }

        const missing = NEEDED
            .filter(([flag]) => !guild.members.me?.permissions.has(flag))
            .map(([, name]) => `**${name}**`);

        if (missing.length) {
            return interaction.reply({
                content: `⚠️ Vexa butuh izin ${missing.join(" sama ")} dulu.`,
                flags: MessageFlags.Ephemeral
            });
        }

        await interaction.deferReply({ flags: MessageFlags.Ephemeral });

        const results = await applyAutomodRules(guild, {
            logChannelId,
            promoChannel: interaction.options.getChannel("promo")
        });

        const lines = results.map(r => r.status === "failed"
            ? `⚠️ **${r.name}**: gagal (${r.error})`
            : `✅ **${r.name}**: ${STATUS[r.status]}`);

        lines.push(
            "",
            "-# Link invite Synd1cate yang dibikin setelah ini belum dikecualiin. Jalanin perintah ini lagi kalau perlu."
        );

        await interaction.editReply({ content: lines.join("\n") });

    }

};
