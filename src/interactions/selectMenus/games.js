import roles from "../../config/roles.js";
import { isVerified, GAMES_UPDATED_TEXT, gamesNextStepText } from "../../utils/welcome/text.js";

const GAME_ROLES = {
    nfs: roles.NFS,
    delta: roles.DELTA,
    valorant: roles.VALORANT,
    gta: roles.GTA,
    pubg: roles.PUBG,
    ml: roles.ML,
    roblox: roles.ROBLOX,
    cs2: roles.CS2,
    minecraft: roles.MINECRAFT,
    racing_master: roles.RACING_MASTER,
};

export default {

    customId: "games-role-menu",

    async execute(interaction) {

        const member = interaction.member;

        // Hapus semua role game dulu
        await member.roles.remove(Object.values(GAME_ROLES));

        // Tambahkan role yang dipilih
        for (const value of interaction.values) {

            const roleId = GAME_ROLES[value];

            if (roleId) {
                await member.roles.add(roleId);
            }

        }

        // Belum verify → sekalian tunjukin langkah terakhirnya.
        await interaction.reply({
            content: isVerified(member) ? GAMES_UPDATED_TEXT : gamesNextStepText(),
            ephemeral: true
        });

    }

}