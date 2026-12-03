import { SlashCommandBuilder, PermissionFlagsBits, MessageFlags } from "discord.js";
import { isOwner } from "../../utils/aiSecurity.js";
import { runBackfill, isBackfillRunning } from "../../utils/wrapped/backfill.js";

// Narik history chat sejak 1 Jan 2026 buat Wrapped. Cukup sekali; kalau
// keputus (bot restart), jalanin ulang aja, hasilnya tetep bener.

const PROGRESS_EVERY_MS = 15_000;
const fmt = n => n.toLocaleString("en-US");

export default {

    data: new SlashCommandBuilder()
        .setName("wrapped-backfill")
        .setDescription("Pull chat history since Jan 1 2026 for Wrapped (owner only).")
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

    async execute(interaction) {

        if (!isOwner(interaction.user.id, interaction.member)) {
            return interaction.reply({ content: "Command ini khusus owner.", flags: MessageFlags.Ephemeral });
        }
        if (isBackfillRunning()) {
            return interaction.reply({ content: "Backfill lagi jalan, tunggu selesai dulu.", flags: MessageFlags.Ephemeral });
        }

        await interaction.deferReply({ flags: MessageFlags.Ephemeral });

        let lastEdit = Date.now();
        const onProgress = ({ done, total, chats }) => {
            if (Date.now() - lastEdit < PROGRESS_EVERY_MS) return;
            lastEdit = Date.now();
            interaction.editReply(`Narik history chat... ${done}/${total} channel, ${fmt(chats)} chat`).catch(() => {});
        };

        let text;
        try {
            const { read, skipped, chats } = await runBackfill(interaction.guild, onProgress);
            text = `Selesai. ${fmt(read)} channel dibaca, ${fmt(skipped)} dilewatin (nggak ada izin), ${fmt(chats)} chat sejak 1 Jan 2026.`;
        } catch (error) {
            if (error.code === "BACKFILL_RUNNING") {
                text = "Backfill lagi jalan, tunggu selesai dulu.";
            } else {
                console.error("❌ Backfill Wrapped gagal:", error);
                text = "Backfill gagal. Detailnya ada di log pm2.";
            }
        }

        console.log(`📥 Wrapped backfill: ${text}`);

        // Token interaction cuma idup 15 menit. Kalau backfill lebih lama, laporannya lewat DM.
        await interaction.editReply(text)
            .catch(() => interaction.user.send(text).catch(() => {}));

    }

};
