import {
    SlashCommandBuilder,
    EmbedBuilder,
    AttachmentBuilder,
    ChannelType,
    PermissionFlagsBits,
    MessageFlags
} from "discord.js";
import fs from "fs";
import path from "path";
import { MEMORY } from "../../config/memory.js";
import { EMBED_COLOR, EMBED_FOOTER } from "../../config/constants.js";
import safeSend from "../../utils/safeSend.js";

// Announcement fitur "Vexa inget lu" (Indonesia + English).
// Poster opsional: dipasang kalau file-nya ada.

const POSTER_PATH = path.join(process.cwd(), "src", "assets", "memory", "vexa-inget-poster.png");
const POSTER_NAME = "vexa-inget.png";

const ID_TEXT = [
    "Mulai sekarang Vexa bisa inget hal kecil soal kamu dari obrolan kalian, misalnya game yang kamu mainin atau nama panggilan kamu. Jadi pas kamu mention @Vexa lagi, dia nggak mulai dari nol.",
    "",
    "Ada dua cara Vexa nyatet:",
    "• Kamu yang minta, misalnya \"@Vexa inget ya, aku main Valorant, role duelist\"",
    "• Vexa nyatet sendiri kalau kamu nyebut sesuatu soal diri kamu",
    "",
    "Tiap kali Vexa nyatet, di bawah jawabannya ada tanda 📝, jadi nggak ada yang kecatet diam-diam.",
    "",
    "• Maksimal 10 catatan per orang",
    "• Catatan kamu cuma dipake pas kamu sendiri ngobrol sama Vexa, dan nggak ada yang bisa liat selain kamu",
    "• Liat, hapus, atau matiin pencatatan otomatis lewat `/vexa-inget`",
    "• Kalau kamu keluar dari server, semua catatan kamu ikut kehapus",
    "",
    "Chat biasa di server tetep nggak disimpen. Yang dicatet cuma dari obrolan yang mention Vexa."
].join("\n");

const EN_TEXT = [
    "Vexa can now remember small things about you from your chats with her, like the games you play or what you like to be called. So next time you mention @Vexa, she doesn't start from zero.",
    "",
    "Vexa takes notes in two ways:",
    "• You ask, for example \"@Vexa remember, I play Valorant as a duelist\"",
    "• Vexa notes it herself when you mention something about yourself",
    "",
    "Every time Vexa saves a note, you'll see a 📝 under her reply, so nothing gets saved quietly.",
    "",
    "• Up to 10 notes per person",
    "• Your notes are only used when you talk to Vexa, and nobody else can see them",
    "• See, delete, or turn off automatic notes with `/vexa-inget`",
    "• If you leave the server, all your notes are deleted",
    "",
    "Regular chat in the server is still never stored. Notes only come from messages that mention Vexa."
].join("\n");

export default {

    data: new SlashCommandBuilder()
        .setName("vexa-inget-announce")
        .setDescription("Kirim announcement fitur Vexa inget.")
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
        .addChannelOption(option =>
            option
                .setName("channel")
                .setDescription("Channel tujuan (default: announcement).")
                .addChannelTypes(ChannelType.GuildText, ChannelType.GuildAnnouncement)
                .setRequired(false)
        )
        .addBooleanOption(option =>
            option
                .setName("everyone")
                .setDescription("Tag @everyone (default: ya).")
                .setRequired(false)
        ),

    async execute(interaction) {

        const channel = interaction.options.getChannel("channel")
            ?? interaction.guild.channels.cache.get(MEMORY.announceChannelId);

        if (!channel?.isTextBased?.()) {
            return interaction.reply({
                content: "⚠️ Channel nggak ketemu atau bukan channel teks.",
                flags: MessageFlags.Ephemeral
            });
        }

        // Upload poster bisa lebih dari 3 detik, jadi defer dulu.
        await interaction.deferReply({ flags: MessageFlags.Ephemeral });

        const tagEveryone = interaction.options.getBoolean("everyone") ?? true;
        const hasPoster = fs.existsSync(POSTER_PATH);

        const embed = new EmbedBuilder()
            .setColor(EMBED_COLOR)
            .setTitle("📝 Vexa sekarang bisa inget")
            .setDescription(ID_TEXT)
            .addFields({ name: "English", value: EN_TEXT })
            .setFooter(EMBED_FOOTER);

        if (hasPoster) embed.setImage(`attachment://${POSTER_NAME}`);

        const sent = await safeSend(channel, {
            content: tagEveryone ? "||@everyone||" : undefined,
            embeds: [embed],
            files: hasPoster ? [new AttachmentBuilder(POSTER_PATH, { name: POSTER_NAME })] : []
        });

        await interaction.editReply(sent
            ? `✅ Announcement Vexa inget terkirim ke ${channel}.`
            : `⚠️ Gagal kirim ke ${channel}, cek izin Vexa di channel itu.`);

    }

};
