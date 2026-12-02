import db from "./db.js";

const getStmt = db.prepare(
    "SELECT channel_id FROM levelup_config WHERE guild_id = ?"
);

const setStmt = db.prepare(`
    INSERT INTO levelup_config (guild_id, channel_id)
    VALUES (@guildId, @channelId)
    ON CONFLICT(guild_id)
    DO UPDATE SET channel_id = @channelId
`);

export function getLevelUpChannel(guildId) {
    return getStmt.get(guildId)?.channel_id ?? null;
}

export function setLevelUpChannel(guildId, channelId) {
    setStmt.run({ guildId, channelId });
}
