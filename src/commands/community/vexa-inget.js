import { SlashCommandBuilder, MessageFlags } from "discord.js";
import { memoryView } from "../../utils/memory/view.js";

export default {

    data: new SlashCommandBuilder()
        .setName("vexa-inget")
        .setDescription("Liat dan atur apa aja yang Vexa inget soal kamu.")
        .setDMPermission(false),

    async execute(interaction) {
        await interaction.reply({
            ...memoryView(interaction.guildId, interaction.user.id),
            flags: MessageFlags.Ephemeral
        });
    }

};
