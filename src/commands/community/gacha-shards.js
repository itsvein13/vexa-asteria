import { SlashCommandBuilder, EmbedBuilder } from "discord.js";
import { spendShards, addShards } from "../../database/economy.js";
import { EMBED_COLOR, EMBED_FOOTER } from "../../config/constants.js";
import COLORS from "../../config/colors.js";
import safeSend from "../../utils/safeSend.js";

// Semua hadiah dihitung dari harga tarikan, biar harga kecil nggak
// bisa dipakai nyetak Shards. Rata-rata balik ~89% dari harga
// (0.98 × 0.70 + 0.02 × 10), jadi gacha ini nyedot Shards, bukan nyetak.
const DEFAULT_PRICE = 500;
const MIN_PRICE = 100;
const MAX_PRICE = 10000;
const JACKPOT_CHANCE = 0.02;
const JACKPOT_MULTIPLIER = 10;   // harga 500 → jackpot 5.000
const NORMAL_MIN_MULTIPLIER = 0.1;
const NORMAL_MAX_MULTIPLIER = 1.3;

/** Kalimat buat yang dapet biasa. */
const NORMAL_LINES = [
    "Mayan lah, pelan-pelan menang",
    "Gas lagi, siapa tau berikutnya gede",
    "Nggak segede itu, tapi tetep serah",
    "Hampir aja, coba lagi nanti"
];

/** Kalimat buat yang kena JACKPOT. */
const JACKPOT_LINES = [
    "JACKPOT! 🎉 Lu baru aja nabrak gede!",
    "BOOM! 💥 Jackpot nyangkut di lu!",
    "GILA! 🎊 Lu pecahin jackpot!",
    "JACKPOT!!! 🔥 Lu sultan hari ini!"
];

function pick(list) {
    return list[Math.floor(Math.random() * list.length)];
}

function roll(price, rng = Math.random) {

    if (rng() < JACKPOT_CHANCE) {
        return { jackpot: true, amount: price * JACKPOT_MULTIPLIER };
    }

    const multiplier = NORMAL_MIN_MULTIPLIER + rng() * (NORMAL_MAX_MULTIPLIER - NORMAL_MIN_MULTIPLIER);

    return { jackpot: false, amount: Math.round(price * multiplier) };

}

/**
 * Gacha Shards: bayar Shards, dapet Shards acak. Kena jackpot = gede.
 */
export default {

    data: new SlashCommandBuilder()
        .setName("gacha-shards")
        .setDescription("Tarik gacha Shards — dapet Shards acak, kena jackpot = gede!")
        .addIntegerOption(option =>
            option
                .setName("price")
                .setDescription(`Harga tarikan, ${MIN_PRICE}–${MAX_PRICE} (default ${DEFAULT_PRICE}). Hadiah ikut harga.`)
                .setRequired(false)
                .setMinValue(MIN_PRICE)
                .setMaxValue(MAX_PRICE)
        ),

    async execute(interaction) {

        const price = interaction.options.getInteger("price") ?? DEFAULT_PRICE;

        const paid = spendShards(interaction.user.id, interaction.guild.id, price);

        if (!paid.ok) {
            const embed = new EmbedBuilder()
                .setColor(COLORS.danger)
                .setDescription(`❌ Saldo kurang — tarikan butuh 💎 **${price.toLocaleString()}**, saldomu **${paid.balance.toLocaleString()}**.`)
                .setFooter(EMBED_FOOTER);
            return interaction.reply({ embeds: [embed] });
        }

        const result = roll(price);
        const balance = addShards(interaction.user.id, interaction.guild.id, result.amount);

        const embed = new EmbedBuilder()
            .setColor(result.jackpot ? "#FFC107" : EMBED_COLOR)
            .setTitle(result.jackpot ? "🎰 JACKPOT!" : "🎰 Gacha Shards")
            .setDescription([
                result.jackpot ? pick(JACKPOT_LINES) : pick(NORMAL_LINES),
                "",
                `Lu dapet 💎 **${result.amount.toLocaleString()} Shards** dari tarikan ${price.toLocaleString()}.`,
                "",
                `Saldo sekarang: 💎 **${balance.toLocaleString()} Shards**`
            ].join("\n"))
            .setFooter(EMBED_FOOTER);

        await interaction.reply({ embeds: [embed] });

        // Kalau jackpot, embed di atas udah publik — tambah pengumuman
        // singkat biar makin rame (tanpa kirim embed ke-2 yang nyaris sama).
        if (result.jackpot) {

            const channel = interaction.channel;

            if (channel?.isTextBased?.()) {
                await safeSend(channel, {
                    content: `🎰 **${interaction.user}** JACKPOT — 💎 ${result.amount.toLocaleString()} Shards! 🔥`
                });
            }

        }

    }

};

export { JACKPOT_CHANCE, JACKPOT_MULTIPLIER, roll };
