import { SlashCommandBuilder, EmbedBuilder, AttachmentBuilder, MessageFlags } from "discord.js";
import { WRAPPED } from "../../config/wrapped.js";
import { EMBED_COLOR, EMBED_FOOTER } from "../../config/constants.js";
import { isOwner } from "../../utils/aiSecurity.js";
import { nextResetAt, wibDayKey } from "../../database/daily.js";
import { getLastPostDay, markPosted } from "../../database/wrapped.js";
import { generateWrappedCard } from "../../utils/wrapped/card.js";

// Member yang kartunya lagi dibikin, biar /wrapped dobel nggak render dua kali.
const inProgress = new Set();

const notice = text => ({
    embeds: [new EmbedBuilder().setColor(EMBED_COLOR).setDescription(text).setFooter(EMBED_FOOTER)],
    flags: MessageFlags.Ephemeral
});

export default {

    data: new SlashCommandBuilder()
        .setName("wrapped")
        .setDescription("Post your SYND1CATE Wrapped 2026 card."),

    async execute(interaction, _client, { makeCard = generateWrappedCard, now = Date.now() } = {}) {

        const { user, member, guildId } = interaction;

        if (interaction.channelId !== WRAPPED.channelId && user.id !== WRAPPED.ownerId) {
            return interaction.reply(notice(`Wrapped only works in <#${WRAPPED.channelId}>.`));
        }

        const owner = isOwner(user.id, member);

        if (!owner && now < WRAPPED.opensAt) {
            return interaction.reply(notice("Wrapped 2026 opens on Dec 24."));
        }
        if (!owner && now >= WRAPPED.closesAt) {
            return interaction.reply(notice("Wrapped 2026 is closed. See you next year."));
        }
        if (!owner && getLastPostDay(guildId, user.id) === wibDayKey(now)) {
            const reset = `<t:${Math.floor(nextResetAt(now) / 1000)}:R>`;
            return interaction.reply(notice(`You already posted your Wrapped today. Try again ${reset}.`));
        }
        if (inProgress.has(user.id)) {
            return interaction.reply(notice("Your card is still being made."));
        }

        inProgress.add(user.id);

        try {
            await interaction.deferReply();

            try {
                const png = await makeCard(member);
                await interaction.editReply({ files: [new AttachmentBuilder(png, { name: "wrapped-2026.png" })] });
            } catch (error) {
                console.error("❌ Kartu Wrapped gagal:", error);
                await interaction.deleteReply().catch(() => {});
                await interaction.followUp(notice("Couldn't make your card. Try again in a bit.")).catch(() => {});
                return;
            }

            markPosted(guildId, user.id, now);
        } finally {
            inProgress.delete(user.id);
        }

    }

};
