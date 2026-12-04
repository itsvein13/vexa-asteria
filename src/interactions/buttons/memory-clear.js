import { getNotes } from "../../database/memory.js";
import { buildClearConfirm, ownsMenu } from "../../utils/memory/view.js";

export default {

    customId: "memory-clear",

    async execute(interaction) {
        if (!(await ownsMenu(interaction))) return;
        const count = getNotes(interaction.guildId, interaction.user.id).length;
        await interaction.update(buildClearConfirm(interaction.user.id, count));
    }

};
