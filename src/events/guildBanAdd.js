import { sendBan } from "../utils/welcome/memberEvents.js";

export default {

    name: "guildBanAdd",

    async execute(ban) {

        if (ban.user?.bot) return;

        await sendBan(ban);

    }

};
