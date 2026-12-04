import { memoryView, ownsMenu } from "../../utils/memory/view.js";

export default {

    customId: "memory-clear-no",

    async execute(interaction) {
        if (!(await ownsMenu(interaction))) return;
        await interaction.update(memoryView(interaction.guildId, interaction.user.id));
    }

};
