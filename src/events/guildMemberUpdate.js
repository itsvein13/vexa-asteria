import roles from "../config/roles.js";
import { handleBoost } from "../utils/welcome/memberEvents.js";

// Role utama yang saling eksklusif — satu member cuma boleh pegang satu.
// Urutan array = prioritas saat cabut otomatis: VTUBER = STREAMER > LADIES > WANDERER.
// (VTUBER setara Streamer, keduanya di atas LADIES & WANDERER. Kalau user pegang
//  dua role dengan prioritas sama, yang disebut duluan di array ini yang dipertahankan.)
const MAIN_ROLES = [
    roles.VTUBER,
    roles.STREAMER,
    roles.LADIES,
    roles.WANDERER
];

export default {

    name: "guildMemberUpdate",

    async execute(oldMember, newMember) {

        if (newMember.user.bot) return;

        // Baru boost → kartu makasih di channel announcement.
        await handleBoost(oldMember, newMember);

        const heldMain = MAIN_ROLES.filter(id => newMember.roles.cache.has(id));
        if (heldMain.length <= 1) return;

        // Pertahankan role prioritas tertinggi, lepas sisanya.
        const keepId = MAIN_ROLES.find(id => heldMain.includes(id));
        const toRemove = heldMain.filter(id => id !== keepId);
        if (toRemove.length === 0) return;

        try {
            await newMember.roles.remove(toRemove);
        } catch (error) {
            console.error(`guildMemberUpdate gagal cabut role utama: ${error.message}`);
        }
    }
};
