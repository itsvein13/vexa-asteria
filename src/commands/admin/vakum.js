import {
    SlashCommandBuilder,
    PermissionFlagsBits,
    MessageFlags
} from "discord.js";
import { setAway, clearAway } from "../../database/awayMode.js";
import { parseAwayDate, formatDateId } from "../../utils/away.js";

// Mode vakum owner: Vexa bales mention ke owner + tiket baru sampai
// tanggal yang dipilih. Cuma owner server yang bisa pake.

const ERRORS = {
    format: "⚠️ Format tanggalnya DD-MM-YYYY, contoh 31-12-2026.",
    past: "⚠️ Tanggal itu udah lewat.",
    far: "⚠️ Maksimal setahun dari sekarang."
};

export default {

    data: new SlashCommandBuilder()
        .setName("vakum")
        .setDescription("Mode vakum owner: Vexa bales mention dan tiket pas kamu off.")
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
        .addSubcommand(sub =>
            sub
                .setName("mulai")
                .setDescription("Nyalain mode vakum sampai tanggal tertentu.")
                .addStringOption(option =>
                    option
                        .setName("sampai")
                        .setDescription("Tanggal balik, format DD-MM-YYYY (contoh 31-12-2026).")
                        .setRequired(true)
                )
        )
        .addSubcommand(sub =>
            sub
                .setName("selesai")
                .setDescription("Matiin mode vakum sekarang.")
        ),

    async execute(interaction) {

        const now = Date.now();
        const reply = content => interaction.reply({ content, flags: MessageFlags.Ephemeral });

        if (interaction.user.id !== interaction.guild.ownerId) {
            return reply("⚠️ Cuma owner server yang bisa pake perintah ini.");
        }

        if (interaction.options.getSubcommand() === "selesai") {
            return reply(clearAway(interaction.guild.id) ? "✅ Mode vakum dimatiin." : "Mode vakum lagi nggak nyala.");
        }

        const parsed = parseAwayDate(interaction.options.getString("sampai"), now);

        if (parsed.error) return reply(ERRORS[parsed.error]);

        setAway(interaction.guild.id, parsed.untilAt, now);

        return reply(`✅ Mode vakum nyala sampai **${formatDateId(parsed.untilAt)}**. Mention ke kamu sama tiket baru bakal dibales Vexa.`);

    }

};
