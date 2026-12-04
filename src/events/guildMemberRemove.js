import { recordLeave } from "../database/inviteTracking.js";
import { forgetMember } from "../database/memory.js";
import { bumpDaily } from "../database/onboarding.js";
import { sendLeave } from "../utils/welcome/memberEvents.js";

export default {

    name: "guildMemberRemove",

    async execute(member) {

        if (member.user.bot) return;

        recordLeave(member.guild.id, member.id);
        bumpDaily(member.guild.id, "leaves");

        // Catatan "Vexa inget lu" ikut dibuang pas member keluar.
        forgetMember(member.guild.id, member.id);

        // Kartu leave di #welcome (dilewatin kalau ternyata di-ban / lagi raid).
        await sendLeave(member);

    }

};
