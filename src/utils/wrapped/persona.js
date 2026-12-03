import { WRAPPED } from "../../config/wrapped.js";
import { formatHour, formatMonth, formatNumber, plural, wibYear } from "./format.js";

/**
 * Persona Wrapped, dicek dari atas, yang pertama cocok dipake.
 * `line` = alasan singkat (dikirim ke AI roast, nggak digambar di kartu).
 */
export function pickPersona(s) {

    const t = WRAPPED.persona;
    const active = s.chats >= t.activeChats;
    const peakIn = ([from, to]) => s.peakHour !== null && s.peakHour >= from && s.peakHour <= to;
    const joinedYear = s.joinedAt === null ? null : wibYear(s.joinedAt);

    if (s.isTopYapper) return { name: "CERTIFIED YAPPER", line: `Top ${WRAPPED.topYappers} chatter of ${WRAPPED.year}` };
    if (active && peakIn(t.nightHours)) return { name: "NIGHT OWL", line: `Most active at ${formatHour(s.peakHour)}` };
    if (active && peakIn(t.earlyHours)) return { name: "EARLY BIRD", line: `Most active at ${formatHour(s.peakHour)}` };
    if (s.invites >= t.recruiterInvites) return { name: "RECRUITER", line: `Brought in ${plural(s.invites, "member")}` };
    if (s.items >= t.spenderItems) return { name: "BIG SPENDER", line: `Bought ${plural(s.items, "item")}` };
    if (s.bestStreak >= t.grinderStreak) return { name: "DAILY GRINDER", line: `${s.bestStreak}-day best streak` };
    if (!active && joinedYear === WRAPPED.year) return { name: "FRESH BLOOD", line: `Joined in ${formatMonth(s.joinedAt)}` };
    if (!active) return { name: "LURKER", line: `${plural(s.chats, "chat")} all year` };
    if (joinedYear !== null && joinedYear < t.ogBeforeYear) return { name: "OG", line: `Here since ${joinedYear}` };
    return { name: "THE REGULAR", line: `${formatNumber(s.chats)} chats in ${WRAPPED.year}` };

}
