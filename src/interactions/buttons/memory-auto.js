import { isAutoEnabled, setAutoEnabled } from "../../database/memory.js";
import { memoryView, ownsMenu } from "../../utils/memory/view.js";

export default {

    customId: "memory-auto",

    async execute(interaction) {
        if (!(await ownsMenu(interaction))) return;
        const { guildId, user } = interaction;
        setAutoEnabled(guildId, user.id, !isAutoEnabled(guildId, user.id));
        await interaction.update(memoryView(guildId, user.id));
    }

};
