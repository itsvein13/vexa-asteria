import { recordLeave } from "../database/inviteTracking.js";
import { forgetMember } from "../database/memory.js";

export default {

    name: "guildMemberRemove",

    async execute(member) {

        if (member.user.bot) return;

        recordLeave(member.guild.id, member.id);

        // Catatan "Vexa inget lu" ikut dibuang pas member keluar.
        forgetMember(member.guild.id, member.id);

    }

};
