import { deleteNotes } from "../../database/memory.js";
import { memoryView, ownsMenu } from "../../utils/memory/view.js";

export default {

    customId: "memory-delete",

    async execute(interaction) {
        if (!(await ownsMenu(interaction))) return;
        deleteNotes(interaction.guildId, interaction.user.id, interaction.values);
        await interaction.update(memoryView(interaction.guildId, interaction.user.id));
    }

};
