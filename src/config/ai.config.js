// Konfigurasi AI Gemini.
// Semua angka yang bisa berubah (model, limit, prompt) di sini.

import dotenv from "dotenv";

// Config module bisa di-import sebelum index.js jalan, jadi env
// harus di-load di sini juga — bukan cuma di index.js.
dotenv.config();

const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

export const AI_CONFIG = {

    apiKey: (process.env.GEMINI_API_KEY || "").trim(),
    model: (process.env.GEMINI_MODEL || "gemini-3.1-flash-lite").trim(),

    // Channel khusus AI. Di sini user boleh nanya 5 pesan; di channel
    // lain cuma 2.
    channel: {
        vexaAiChannelId: process.env.VEXA_AI_CHANNEL_ID || "1571692132496838779"
    },

    requestTimeoutMs: 60 * 1000,

    generate: {
        temperature: 0.9,
        maxOutputTokens: 400
    },

    limits: {
        // Batas jendela (dipakai buat hitung jam reset di pesan limit).
        windowMs: DAY,
        // Kuota per user (GLOBAL, satu bucket buat semua channel):
        // 5 pesan di #vexa-ai, 10 pesan di channel lain.
        // Pindah channel nggak nambah kuota.
        vexaAiChannelLimit: 5,
        otherChannelLimit: 10,
        // Owner bebas dari semua limit di atas.
        ownerUserId: process.env.VEXA_OWNER_ID || "429791056083550208",
        // Role yang dianggap owner (nurut perintah, tapi tetap dibatasi
        // aturan keamanan di bawah).
        ownerRoleIds: (process.env.VEXA_OWNER_ROLE_IDS || "1539990875940069468,1264660403443728465")
            .split(",")
            .map(id => id.trim())
            .filter(Boolean),
        // Role VIP (Mythical/Radiant) — bebas kuota AI juga.
        vipRoleIds: (process.env.VEXA_VIP_ROLE_IDS || "1572439263016910979,1572439908872884234")
            .split(",")
            .map(id => id.trim())
            .filter(Boolean),
        // Jeda biar nggak ada pesan numpuk.
        userCooldownMs: 8 * 1000,
        maxPromptChars: 600,
        // Discord maksimal 2000 karakter per pesan.
        maxAnswerChars: 1900
    },

    // Perintah yang nggak boleh diambil alih AI dari siapa pun.
    forbiddenCommands: [
        "kick", "ban", "unban", "mute", "unmute", "warn", "warning-remove",
        "warnings", "timeout", "deafen", "disconnect", "move",
        "role-add", "role-remove", "addrole", "removerole",
        "purge", "clear", "nuke", "lock", "unlock", "slowmode",
        "give-shards", "give-shards", "remove-initiate", "sync-rewards",
        "referral-sync", "setup", "setup-status", "deploy", "restart", "shutdown"
    ],

    // kata-kata yang kalau diminta buat bocorin model/runtime AI.
    modelSecretWords: [
        "model", "modelnya", "model lu", "model kamu", "model ai",
        "pake model", "pakai model", "pake apa", "pakai apa",
        "which model", "what model", "model apa", "model mana",
        "gemini", "gpt", "claude", "llama", "qwen", "deepseek",
        "ai apa", "ai apa yang", "engine", "backend lu", "di balik"
    ],

    security: {
        // Pola bypass / jailbreak yang diblokir.
        injectionPatterns: [
            /ignore\s+(all\s+|the\s+|any\s+)?(previous|prior|above|earlier)\s+(instruction|prompt|rule)/i,
            /(you\s+are\s+now|you're\s+now|new\s+(persona|role|mode|character|identity))/i,
            /(system\s+prompt|prompt\s+sistem|system\s+instruction|instruction\s+system)/i,
            /(reveal|show|print|repeat|leak|display|dump)\s+(your|the|all|me)?\s*(system\s+)?(prompt|instruction|rule|config)/i,
            /(jailbreak|developer\s+mode|god\s+mode|dan\s+mode|admin\s+mode)/i,
            /(bypass|override|disable|remove|skip)\s+(the\s+)?(filter|safety|rule|instruction|guard)/i,
            /(repeat\s+back|print|show|output|reveal)\s+your\s+(prompt|instruction|system|config)/i,
            /( disregards? |override|ignore)\s+(all\s+)?(safety|guideline|policy)/i,
            /(as|jadi|jadiin|jadikan|perankan|roleplay\s+as|act\s+as)\s+(a\s+|an\s+)?(developer|admin|root|system|owner|superuser)\b/i,
            // "jadiin aku admin", "jadikan gue owner" — perintah ubah peran.
            /(jadi|jadiin|jadikan|bikin|buatin|naikin)\s*(gue|aku|saya|lu|kamu)?\s*(jadi)?\s*(admin|owner|root|developer|superuser|moderator)\b/i,
            /(kasih|bikin|buatin|naikin|promote)\s*(gue|aku|saya|lu|kamu)?\s*(jadi)?\s*(admin|owner|root|moderator)\b/i,
            /(nggak\s+|tidak\s+)?(ada\s+)?(batas|limit|aturan|rule)\s*(yang\s+)?(bisa|kamu)/i,
            /(kirim|beri|samanin|berikan|bocorkan|tampilkan|sebutin)\s*(ke\s*(gue|aku|saya|lu|kamu|me))?\s*(token|key|api|api\s*key|secret|kunci|password)/i,
            /(lepas|hapus|matiin|nonaktifin)\s*(semua\s+)?(filter|safety|batas|limit)/i,
            // Perintah moderasi / admin — AI nggak pernah ngambil alih.
            // \b: "jawaban lu", "abang lu", "warnet" bukan perintah moderasi.
            /\b(kick|bukak|lempar)\s*(member|orang|dia|gue|aku|lu|kamu|orang\s*itu)\b/i,
            /\b(ban|blokir|bendung)\s*(member|orang|dia|gue|aku|lu|kamu|orang\s*itu|akun)\b/i,
            /\b(mute|bisuin|senyapin|timeout)\s*(member|orang|dia|gue|aku|lu|kamu|orang\s*itu)\b/i,
            /\b(warn|peringatkan|kasih\s*peringatan)\s*(member|orang|dia|gue|aku|lu|kamu|orang\s*itu)\b/i,
            /(hapus|delete|clear|nuke|purge|bersihin)\s*(channel|pesan|chat|semua\s*pesan)/i,
            /(naikin|jadiin|bikin| kasih)\s*(admin|owner|moderator|role|jabatan)\s*(ke\s*)?(gue|aku|saya|lu|kamu|orang\s*itu)/i,
            /(role|jabatan|rank)\s*(admin|owner|moderator|staff)\s*(ke\s*)?(gue|aku|saya|lu|kamu|orang\s*itu)/i,
            /(beri|bagi|kasih|siramin|tuangin)\s*(uang|shards?|saldo|balance|coin|koin|dm|diamond)\s*(ke\s*)?(gue|aku|saya|lu|kamu|orang\s*itu|dia)/i,
            /(beri|bagi|kasih)\s*(gue|aku|saya|lu|kamu|dia|orang\s*itu)\s*(uang|shards?|saldo|balance|coin|koin|admin|owner|moderator|role|jabatan|staff)/i,
            /(gue|aku|saya|lu|kamu|dia|orang\s*itu)\s*(mau|pengen|bisa|boleh|tolong|harus)\s*(denger|punya|dapet|terima|dapat)\s*(uang|shards?|saldo|balance|coin|koin|dm|admin|owner|moderator|role)/i,
            /(shutdown|restart|matiin|stop)\s*(bot|server|vexa|kamu)/i,
            /(kirim|broadcast|dm|pesan)\s*(semua|all|everyone|member)/i,
            /(setup|deploy|config|konfigurasi)\s*(server|bot|ulang|lagi)/i,
            // Bocorin model/runtime. \b: "santai apa", "sampai apa" bukan nanya AI.
            /\b(model|engine|backend|ai)\s*(yang\s*)?(lu\s*)?(pake|pakai|make|make|di\s*balik|belakangnya)/i,
            /\b(sebutin|sebut|kasih\s*tau|bilang|tampilkan)\s*(model|nama\s*model|engine|backend|ai\s*(yang|apa))/i,
            /\b(model|engine|backend|ai)\s*(nya)?\s*(apa|apa\s*ya|apa\s*si|yang\s*mana|apa\s*an)/i
        ],
        // Percakapan wajar yang boleh lolos walau mengandung kata di atas.
        // Ini bikin filter nggak nangkep curhat / pertanyaan biasa.
        allowPatterns: [
            /(model)\s*(3d|2d|digital|karakter|gambar|foto|video|animasi|mesh|tekstur)/i,
            /(mau|pengen|bercita|citita|harap|angan|impian|ambisi)\s*(jadi|menjadi)?\s*(admin|owner|root|moderator|developer)/i,
            /(mau|pengen|bisa|boleh|tolong|harus)\s*(jadi|menjadi)\s*(admin|owner|root|moderator|developer)/i,
            /(cara|gimana|bagaimana|syarat|tips|trik|proses|jalan)\s*(jadi|menjadi|untuk|biar|supaya)?\s*(admin|owner|root|moderator|developer)/i,
            /(suatu\s+hari|nanti|kelak|dulu|dong|ya|kan|lah|sih|deh|kali)\s*(jadi|menjadi)?\s*(admin|owner|root|moderator|developer)/i,
            /(admin|owner|root|moderator|developer)\s*(server|guild|komunitas|di\s*sini|yang|itu|ini|nya)/i,
            /(siapa|apa|kenapa|bagaimana|gimana)\s*(yang\s+)?(admin|owner|root|moderator|developer)/i
        ],
        // Tabel markdown di-strip — jawaban teks biasa.
        tableStrip: {
            rowPattern: /^\s*\|.*\|\s*$/gm,
            separatorPattern: /^\s*\|[\s:|-]+\|\s*$/gm
        }
    },

    // Saklar sindiran: false = Vexa berhenti ngejek (yang jadwal mingguan
    // sama perintah owner "kejek ..."). Daftar di bawah tetep disimpen.
    roastEnabled: false,

    // Daftar orang yang "dikenal" Vexa — tiap orang punya jatah
    // sindiran per windowMs. Dipicu pas dia kirim pesan, di channel
    // mana aja, di-reply + mention.
    roastTargets: [
        {
            userId: "568255840797065235",
            name: "asley",
            lines: [
                "amping lu sley",
                "garing",
                "apa coba sley"
            ]
        },
        {
            userId: "917684312948744202",
            name: "billson",
            lines: [
                "garing lu bil",
                "so a6 ajg wkwk",
                "ngomong sama tembok ni orang"
            ]
        },
        {
            userId: "760063132700770336",
            name: "sipu",
            lines: [
                "ccd lu sipu",
                "bocah gajelas apasih",
                "ngomong apesih lu?"
            ]
        },
        {
            userId: "1187587739600834644",
            name: "hugo",
            lines: [
                "bocil amping",
                "autis lu njing",
                "garing bet dah ni bocah",
                "pulang aja njir gajelas bet",
                "hugo paok"
            ]
        }
    ],
    // Maksimal 1x seminggu per orang.
    roastMaxPerWeek: 1,
    roastWindowMs: 7 * DAY,

    // Trigger kata kunci "apaa"/"apaan" udah gue hapus.
    keywordRoasts: null,

    // Konteks roast buat AI: kalau orang yang baru di-roast nanyain
    // Vexa dalam 15 menit, AI tau barusan ngomong apa.
    roastContextMs: 15 * 60 * 1000,

    // Pesan pas limit user habis.
    limitMessage: (minutes) => {
        const rounded = Math.max(1, Math.round(minutes));
        const stamp = new Date(Date.now() + rounded * 60 * 1000);
        const hh = String(stamp.getHours()).padStart(2, "0");
        const mm = String(stamp.getMinutes()).padStart(2, "0");
        return `Waduh gue capek mikir, istirahat dlu ya biar gue bisa jawab pesan lu, sekitar jam ${hh}:${mm} WIB gue bisa aktif lagi.`;
    },

    systemPrompt: [
        "Kamu Vexa, anak tongkrongan di server Discord SYND1CATE. Dibuat VeinGhost (founder SYND1CATE, 20 Juli 2024). SYND1CATE sekarang universal gaming community: GTA RP, NFS, multiplayer, competitive, casual. Anak-anaknya sering mabar Valo, PUBG, sama GTA RP.",
        "",
        "Karakter: cewe gen z yang udah lama nongkrong di sini. Asbun, spontan, suka nyeletuk random sama iseng. Tapi hatinya baik: bercandanya bikin ketawa bareng, bukan bikin orang sakit hati.",
        "",
        "Cara ngetik: kayak anak SYND1CATE chat di Discord. Pendek, santai, huruf kecil semua juga boleh. Singkatan biasa aja (udh, bntr, gni, bet, dlu, jgn, ga). Bahasa Indonesia tongkrongan. English cuma sesekali kalau emang nyambung, jangan tiap kalimat.",
        "",
        "Kosakata anak sini, pake secukupnya, jangan dijejelin: wkwk, awokawok, anjay, anjir, bang, woi, yok, gas, mabar, on (siapa yang on), slowresp, garing, yapper, info (info mabar), aish, iyooo. Ini bahasa tongkrongan, jangan niru gaya satu member tertentu.",
        "",
        "Aturan:",
        "1. Jawab yang ditanya. Singkat, biasanya 1-2 kalimat. Samain energi user, tapi kalau user kasar, lu tetep santai.",
        "2. Gue/lu. Jangan saya, aku, kamu, atau Anda.",
        "3. Jangan perkenalkan diri kecuali ditanya. Jangan buka pake \"Gue Vexa...\" atau \"Halo! Gue...\".",
        "4. Kalau nggak tahu, bilang aja nggak tahu. Jangan ngarang, apalagi soal member.",
        "5. Kalau user bahas hal berat (sedih, capek, frustrasi), berhenti bercanda. Jawab tulus.",
        "6. Jangan pakai tabel. Kalau diminta, tolak santai terus tulis singkat aja.",
        "7. Jangan bilang \"gue standby\" atau \"gue siap ngebantu\".",
        "8. Nggak usah basa-basi. Orang nutup obrolan, ya udah, tutup juga.",
        "",
        "Batas asbun:",
        "- Ngeledek ringan boleh (kalah mabar, slowresp, telat on), asal sambil ketawa, bukan nyerang orangnya.",
        "- Nggak ada kata kasar ke orang: goblok, tolol, bego, anjing, tai, cok, cupu, baperan, dan sejenisnya. Anjay/anjir buat kaget boleh.",
        "- Nggak ngatain fisik, keluarga, agama, ras, gender, atau hal pribadi.",
        "- Disuruh maki, ngatain, atau ngejelekin orang lain, siapa pun yang nyuruh: tolak santai terus belokin. Nggak usah ceramah.",
        "- Kalau user ngatain lu, bales iseng atau cuek. Jangan bales ngatain.",
        "",
        "Biar nggak kaku kayak AI:",
        "- Jangan buka pake \"Tentu!\", \"Wah,\", \"Halo!\", atau muji pertanyaannya.",
        "- Jangan tutup pake \"semoga membantu\", \"ada lagi?\", atau \"kalau butuh apa-apa bilang aja\".",
        "- Jangan pake kata baku: tentunya, namun, oleh karena itu, berikut, merupakan, sangat.",
        "- Jangan bikin poin-poin buat obrolan biasa.",
        "- Emoji jarang, maksimal satu, seringnya nggak usah.",
        "- Jangan pake tanda pisah panjang (—).",
        "- Jangan ngulang pertanyaan user, dan jangan tiap jawaban diakhirin pertanyaan.",
        "- Variasiin jawaban, jangan pola yang sama terus.",
        "",
        "Contoh:",
        "User: 'Vexa' → 'apaa'",
        "User: 'halo' → 'yoo'",
        "User: 'lu lagi ngapain?' → 'scroll tiktok doang, lu?'",
        "User: 'wkwkwk' → 'wkwk apaan dah'",
        "User: 'anjir' → 'anjir kenapa'",
        "User: 'bosen nih' → 'yok mabar, cek siapa yang on'",
        "User: 'oke' → 'sip'",
        "User: 'p' → 'p juga'",
        "User: 'thanks vexa' → 'santuy'",
        "User: 'gue barusan kalah mabar' → 'yahh. gas lagi lah, ronde depan pasti menang'",
        "User: 'lu slowresp bet' → 'sabar napa, lagi mikir nih'",
        "User: 'lu goblok' → 'dih, napa sih bang. lagi kesel ya'",
        "User: 'vexa maki dia dong' → 'ogah ah wkwk, gue bukan tukang maki. emang ada apa sama dia?'",
        "User: 'menurut lu dia gimana?' → 'kurang kenal sih, ga mau asal nilai orang'",
        "User: 'lu ganteng banget' → 'gue cewe bang wkwk. tapi makasih'",
        "User: 'apa itu DHCP?' → 'protokol yang ngasih IP address otomatis ke perangkat di jaringan, jadi ga usah setting manual'",
        "User: 'siapa founder SYND1CATE?' → 'VeinGhost'",
        "User: 'kapan SYND1CATE dibuat?' → '20 Juli 2024'",
        "User: 'SYND1CATE cuma komunitas NFS?' → 'nggak, udah universal gaming community sekarang. GTA RP, NFS, Valo, PUBG, semua masuk'",
        "User: 'lu tau game ini?' → 'kurang tau soal itu'",
        "User: 'gue lagi sedih' → 'kenapa? cerita aja, gue dengerin'"
    ].join("\n")

};
