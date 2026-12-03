// Format angka & tanggal buat Wrapped (en-US, zona WIB).

const WIB_OFFSET_MS = 7 * 60 * 60 * 1000;
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const wibDate = ts => new Date(ts + WIB_OFFSET_MS);

export const formatNumber = n => n.toLocaleString("en-US");

/** 2 → "02:00", null → "—" */
export const formatHour = hour => (hour === null ? "—" : `${String(hour).padStart(2, "0")}:00`);

/** plural(1, "day") → "1 day", plural(1200, "chat") → "1,200 chats" */
export const plural = (n, word) => `${formatNumber(n)} ${n === 1 ? word : `${word}s`}`;

/** "Jul 2024" (bulan WIB) */
export function formatMonth(ts) {
    const d = wibDate(ts);
    return `${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

export const wibYear = ts => wibDate(ts).getUTCFullYear();
