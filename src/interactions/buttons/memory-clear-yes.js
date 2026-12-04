import { deleteAllNotes } from "../../database/memory.js";
import { memoryView, ownsMenu } from "../../utils/memory/view.js";

export default {

    customId: "memory-clear-yes",

    async execute(interaction) {
        if (!(await ownsMenu(interaction))) return;
        deleteAllNotes(interaction.guildId, interaction.user.id);
        await interaction.update(memoryView(interaction.guildId, interaction.user.id));
    }

};
