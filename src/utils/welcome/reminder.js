import { ONBOARDING } from "../../config/onboarding.js";
import { dueReminders, markReminded, markOnboardingVerified } from "../../database/onboarding.js";
import { reminderText, isVerified } from "./text.js";

const GUILD_ID = process.env.GUILD_ID;

/**
 * DM pengingat buat member yang udah 24 jam belum verify. Tiap member
 * cuma diurus sekali: kekirim, DM ketutup, atau udah keluar.
 * @returns {Promise<number>} jumlah DM yang kekirim
 */
export async function runReminders(guild, now = Date.now()) {

    let sent = 0;

    for (const { userId } of dueReminders(guild.id, now, ONBOARDING.reminderAfterMs)) {

        const member = await guild.members.fetch(userId).catch(() => null);

        if (!member) {
            markReminded(guild.id, userId, now);
            continue;
        }

        if (isVerified(member)) {
            // Verify lewat jalur lain (mis. dikasih role sama staff).
            markOnboardingVerified(guild.id, userId, now);
            continue;
        }

        try {
            await member.send({ content: reminderText() });
            sent++;
        } catch (error) {
            console.warn(`⚠️ DM pengingat ke ${member.user.tag} gagal (DM ketutup?): ${error.message}`);
        }

        markReminded(guild.id, userId, now);

    }

    return sent;

}

let started = false;

/** Cek pengingat sekali pas nyala, terus tiap 30 menit. */
export function startReminderJob(client) {

    if (started) return;
    started = true;

    const tick = async () => {
        const guild = client.guilds.cache.get(GUILD_ID) ?? client.guilds.cache.first();
        if (!guild) return;
        try {
            await runReminders(guild);
        } catch (error) {
            console.error("⚠️ Job pengingat verify gagal:", error.message);
        }
    };

    tick();
    setInterval(tick, ONBOARDING.checkIntervalMs).unref();

}
