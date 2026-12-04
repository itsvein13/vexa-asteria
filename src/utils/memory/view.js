import {
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    EmbedBuilder,
    MessageFlags,
    StringSelectMenuBuilder
} from "discord.js";
import { EMBED_COLOR, EMBED_FOOTER } from "../../config/constants.js";
import { MEMORY } from "../../config/memory.js";
import { getNotes, isAutoEnabled } from "../../database/memory.js";

// Tampilan /vexa-inget. Dipake command-nya dan semua tombol/menu,
// jadi tiap aksi tinggal update pesan dengan tampilan terbaru.

const TITLE = "📝 Yang Vexa inget soal kamu";
const SOURCE_LABEL = { member: "dari kamu", vexa: "dicatet Vexa" };

const cut = (text, max) => (text.length > max ? `${text.slice(0, max - 1)}…` : text);

function embed(description) {
    return new EmbedBuilder()
        .setColor(EMBED_COLOR)
        .setTitle(TITLE)
        .setDescription(description)
        .setFooter(EMBED_FOOTER);
}

export function buildMemoryView(userId, notes, autoEnabled) {

    const list = notes.length
        ? notes.map((note, i) => `${i + 1}. ${note.text} · ${SOURCE_LABEL[note.source]}`).join("\n")
        : 'Vexa belum inget apa-apa soal kamu. Coba bilang "@Vexa inget ya, ...".';

    const status = `Catat otomatis: **${autoEnabled ? "Nyala" : "Mati"}** · ${notes.length}/${MEMORY.maxNotes} catatan`;

    const components = [];

    if (notes.length) {
        components.push(new ActionRowBuilder().addComponents(
            new StringSelectMenuBuilder()
                .setCustomId(`memory-delete:${userId}`)
                .setPlaceholder("Pilih catatan yang mau dihapus")
                .setMinValues(1)
                .setMaxValues(notes.length)
                .addOptions(notes.map((note, i) => ({
                    label: `${i + 1}. ${cut(note.text, 90)}`,
                    description: SOURCE_LABEL[note.source],
                    value: String(note.id)
                })))
        ));
    }

    components.push(new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId(`memory-clear:${userId}`)
            .setLabel("Hapus semua")
            .setStyle(ButtonStyle.Danger)
            .setDisabled(notes.length === 0),
        new ButtonBuilder()
            .setCustomId(`memory-auto:${userId}`)
            .setLabel(`Catat otomatis: ${autoEnabled ? "Nyala" : "Mati"}`)
            .setStyle(autoEnabled ? ButtonStyle.Success : ButtonStyle.Secondary)
    ));

    return { embeds: [embed(`${list}\n\n${status}`)], components };

}

export function buildClearConfirm(userId, count) {
    return {
        embeds: [embed(`Yakin hapus semua ${count} catatan? Ini nggak bisa dibalikin.`)],
        components: [new ActionRowBuilder().addComponents(
            new ButtonBuilder().setCustomId(`memory-clear-yes:${userId}`).setLabel("Ya, hapus").setStyle(ButtonStyle.Danger),
            new ButtonBuilder().setCustomId(`memory-clear-no:${userId}`).setLabel("Batal").setStyle(ButtonStyle.Secondary)
        )]
    };
}

/** Tampilan terbaru dari database. */
export function memoryView(guildId, userId) {
    return buildMemoryView(userId, getNotes(guildId, userId), isAutoEnabled(guildId, userId));
}

/** customId "nama:<userId>": cuma pemiliknya yang boleh pake. */
export async function ownsMenu(interaction) {
    if (interaction.customId.split(":")[1] === interaction.user.id) return true;
    await interaction.reply({ content: "Ini bukan menu kamu.", flags: MessageFlags.Ephemeral });
    return false;
}
