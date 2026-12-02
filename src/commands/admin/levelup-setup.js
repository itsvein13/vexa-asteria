import {
    SlashCommandBuilder,
    ChannelType,
    PermissionFlagsBits,
    MessageFlags
} from "discord.js";

import { setLevelUpChannel } from "../../database/levelUpConfig.js";

export default {

    data: new SlashCommandBuilder()
        .setName("levelup-setup")
        .setDescription("Set the channel where level-up announcements are posted.")
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
        .addChannelOption(option =>
            option
                .setName("channel")
                .setDescription("Channel for level-up announcements.")
                .addChannelTypes(ChannelType.GuildText)
                .setRequired(true)
        ),

    async execute(interaction) {

        const channel = interaction.options.getChannel("channel");

        setLevelUpChannel(interaction.guild.id, channel.id);

        const canPost = channel.permissionsFor(interaction.guild.members.me)?.has([
            PermissionFlagsBits.ViewChannel,
            PermissionFlagsBits.SendMessages,
            PermissionFlagsBits.EmbedLinks
        ]);

        await interaction.reply({
            content: [
                `✅ Pengumuman naik level sekarang dikirim ke ${channel}.`,
                canPost ? "" : "-# ⚠️ Vexa belum punya izin View Channel / Send Messages / Embed Links di channel itu, jadi pengumumannya belum bisa kekirim.",
                "-# Berlaku buat naik level dari chat maupun `/daily`."
            ].filter(Boolean).join("\n"),
            flags: MessageFlags.Ephemeral
        });

    }

};
