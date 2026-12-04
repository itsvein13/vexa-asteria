import { ONBOARDING } from "../../config/onboarding.js";

// Teks alur member baru (ID + EN di baris -#). Teksnya udah disetujui
// owner, jangan diubah tanpa nanya.

const roleMenu = () => `<#${ONBOARDING.roleMenuChannelId}>`;
const verify = () => `<#${ONBOARDING.verifyChannelId}>`;
const rules = () => `<#${ONBOARDING.rulesChannelId}>`;

/** Punya salah satu role main (Wanderer, Streamer, VTuber, Ladies). */
export function isVerified(member) {
    return ONBOARDING.verifiedRoles.some(id => member.roles.cache.has(id));
}

export function welcomeText(memberId) {
    return [
        `👋 Halo <@${memberId}>, selamat datang di **Synd1cate**!`,
        "Biar bisa ikut ngobrol, beresin 2 langkah ini dulu:",
        `**1.** Ambil role game kamu di ${roleMenu()}`,
        `**2.** Klik **Join Synd1cate** di ${verify()}`,
        `Jangan lupa baca ${rules()} juga ya.`,
        `-# Welcome to Synd1cate! To start chatting, pick your game roles in ${roleMenu()}, then hit Join Synd1cate in ${verify()}. Don't forget to read ${rules()}.`
    ].join("\n");
}

export const GAMES_UPDATED_TEXT = "✅ Your game roles have been updated!";

export function gamesNextStepText() {
    return [
        `✅ Role game kamu udah disimpen. Tinggal satu langkah: klik **Join Synd1cate** di ${verify()} biar bisa chat.`,
        `-# Your game roles are saved. One step left: hit Join Synd1cate in ${verify()} to start chatting.`
    ].join("\n");
}

export function reminderText() {
    return [
        `Hai, kamu udah gabung di **Synd1cate** dari kemarin tapi belum verify. Ambil role game di ${roleMenu()}, terus klik **Join Synd1cate** di ${verify()} biar bisa ikut ngobrol.`,
        `-# You joined Synd1cate yesterday but haven't verified yet. Pick a game role in ${roleMenu()}, then hit Join Synd1cate in ${verify()} to start chatting.`
    ].join("\n");
}

/** Teks di atas kartu boost (channel announcement). */
export function boostText(memberId) {
    return [
        `💜 Makasih udah boost **Synd1cate**, <@${memberId}>!`,
        "-# Thank you for boosting Synd1cate!"
    ].join("\n");
}
