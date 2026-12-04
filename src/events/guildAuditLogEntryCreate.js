import { handleAuditEntry } from "../utils/antiNuke.js";

// Butuh intent GuildModeration + izin View Audit Log.
export default {

    name: "guildAuditLogEntryCreate",

    async execute(entry, guild) {

        await handleAuditEntry(entry, guild);

    }

};
