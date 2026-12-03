import {
    SlashCommandBuilder,
    EmbedBuilder,
    AttachmentBuilder,
    ChannelType,
    PermissionFlagsBits,
    MessageFlags
} from "discord.js";
import path from "path";
import { WRAPPED } from "../../config/wrapped.js";
import { EMBED_COLOR, EMBED_FOOTER } from "../../config/constants.js";
import safeSend from "../../utils/safeSend.js";

// Announcement SYND1CATE Wrapped 2026 (Indonesia + English), posternya
// dari src/assets/wrapped/wrapped-poster.png.

const POSTER_PATH = path.join(process.cwd(), "src", "assets", "wrapped", "wrapped-poster.png");
const POSTER_NAME = "synd1cate-wrapped-2026.png";
const wrappedChannel = `<#${WRAPPED.channelId}>`;

const ID_TEXT = [
    `Wrapped udah dibuka. Jalanin \`/wrapped\` di ${wrappedChannel}, nanti Vexa bikinin kartu 2026 kamu: persona kamu tahun ini, enam angka dari waktu kamu di sini (level, jumlah chat, jam paling aktif, channel favorit, streak daily terpanjang, sejak kapan join), sama satu kalimat dari Vexa soal kamu. Biasanya sih roasting.`,
    "",
    "Ada 10 persona, dan yang kamu dapet tergantung gimana kamu ngabisin setahun di sini.",
    "",
    "• Satu kartu per hari, reset jam 00.00 WIB",
    "• Kartunya langsung ke-post di channel, jadi semua orang bisa liat",
    "• Dibuka sampe 31 Jan",
    "",
    "Vexa cuma ngitung jumlah pesan. Isi chat kamu nggak pernah disimpen."
].join("\n");

const EN_TEXT = [
    `Wrapped is open. Run \`/wrapped\` in ${wrappedChannel} and Vexa makes your 2026 card: your persona for the year, six stats from your time here (level, chats, peak hour, top channel, best daily streak, member since), and one line from Vexa about you. Usually a roast.`,
    "",
    "There are 10 personas, and which one you get depends on how you spent the year here.",
    "",
    "• One card per day, resets at 00:00 WIB",
    "• Your card gets posted in the channel, so everyone sees it",
    "• Open until Jan 31",
    "",
    "Vexa only counts messages. What you wrote is never stored."
].join("\n");

export default {

    data: new SlashCommandBuilder()
        .setName("wrapped-announce")
        .setDescription("Kirim announcement SYND1CATE Wrapped 2026.")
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
            ?? interaction.guild.channels.cache.get(WRAPPED.announceChannelId);

        if (!channel?.isTextBased?.()) {
            return interaction.reply({
                content: "⚠️ Channel nggak ketemu atau bukan channel teks.",
                flags: MessageFlags.Ephemeral
            });
        }

        // Upload poster bisa lebih dari 3 detik, jadi defer dulu.
        await interaction.deferReply({ flags: MessageFlags.Ephemeral });

        const tagEveryone = interaction.options.getBoolean("everyone") ?? true;

        const embed = new EmbedBuilder()
            .setColor(EMBED_COLOR)
            .setTitle("🎁 SYND1CATE Wrapped 2026")
            .setDescription(ID_TEXT)
            .addFields({ name: "English", value: EN_TEXT })
            .setImage(`attachment://${POSTER_NAME}`)
            .setFooter(EMBED_FOOTER);

        const sent = await safeSend(channel, {
            content: tagEveryone ? "||@everyone||" : undefined,
            embeds: [embed],
            files: [new AttachmentBuilder(POSTER_PATH, { name: POSTER_NAME })]
        });

        await interaction.editReply(sent
            ? `✅ Announcement Wrapped terkirim ke ${channel}.`
            : `⚠️ Gagal kirim ke ${channel}, cek izin Vexa di channel itu.`);

    }

};
