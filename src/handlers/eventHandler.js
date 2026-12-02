import fs from "fs";
import path from "path";
import { pathToFileURL } from "url";

export default async function loadEvents(client) {
    const eventFiles = fs
        .readdirSync("./src/events")
        .filter(file => file.endsWith(".js"));

    for (const file of eventFiles) {
        const filePath = path.join(process.cwd(), "src", "events", file);

        const event = (await import(pathToFileURL(filePath))).default;

        // Error di satu event cukup di-log. Tanpa ini, promise yang
        // reject nggak ketangkep siapa-siapa dan Node matiin seluruh bot.
        const run = async (...args) => {
            try {
                await event.execute(...args, client);
            } catch (error) {
                console.error(`❌ Error di event "${event.name}":`, error);
            }
        };

        if (event.once) {
            client.once(event.name, run);
        } else {
            client.on(event.name, run);
        }

        console.log(`✅ Loaded event: ${event.name}`);
    }
}