import { SlashCommandBuilder } from "discord.js";
import { generateProfile } from "../../utils/profile/card.js";

export default {

    data: new SlashCommandBuilder()
        .setName("profile")
        .setDescription("View your Synd1cate profile.")
        .addUserOption(option =>
            option
                .setName("member")
                .setDescription("View another member.")
                .setRequired(false)
        ),

    async execute(interaction) {

        await interaction.deferReply();

        const member =
            interaction.options.getMember("member") ??
            interaction.member;

        await interaction.editReply({
            files: [await generateProfile(member)]
        });

    }

};
