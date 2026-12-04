import Database from "better-sqlite3";
import path from "path";
import fs from "fs";

// Database sekarang di data/ (luar src/) supaya ga ikut ter-zip /
// ter-commit bareng kode. Migrasi dari lokasi lama berjalan otomatis.
const DB_DIR = path.join(process.cwd(), "data");
const DB_PATH = path.join(DB_DIR, "vexa.sqlite");

const OLD_DIR = path.join(process.cwd(), "src", "database");

if (!fs.existsSync(DB_DIR)) {
    fs.mkdirSync(DB_DIR, { recursive: true });
}

// Auto-migrasi sekali jalan: kalau db baru belum ada tapi db lama ada,
// pindahkan (termasuk file WAL/SHM biar ga ada transaksi yang hilang).
if (!fs.existsSync(DB_PATH) && fs.existsSync(path.join(OLD_DIR, "vexa.sqlite"))) {

    for (const suffix of ["", "-wal", "-shm"]) {

        const oldFile = path.join(OLD_DIR, `vexa.sqlite${suffix}`);
        const newFile = path.join(DB_DIR, `vexa.sqlite${suffix}`);

        if (fs.existsSync(oldFile)) {
            fs.copyFileSync(oldFile, newFile);
        }

    }

    console.log("📦 Database dimigrasi dari src/database/ ke data/");

}

const db = new Database(DB_PATH);

db.pragma("journal_mode = WAL");

db.exec(`
    CREATE TABLE IF NOT EXISTS levels (
        user_id TEXT NOT NULL,
        guild_id TEXT NOT NULL,
        xp INTEGER NOT NULL DEFAULT 0,
        last_message_at INTEGER NOT NULL DEFAULT 0,
        PRIMARY KEY (user_id, guild_id)
    );

    CREATE TABLE IF NOT EXISTS daily (
        user_id TEXT NOT NULL,
        guild_id TEXT NOT NULL,
        last_claim_at INTEGER NOT NULL DEFAULT 0,
        streak INTEGER NOT NULL DEFAULT 0,
        PRIMARY KEY (user_id, guild_id)
    );

    CREATE TABLE IF NOT EXISTS economy (
        user_id TEXT NOT NULL,
        guild_id TEXT NOT NULL,
        balance INTEGER NOT NULL DEFAULT 0,
        unlimited INTEGER NOT NULL DEFAULT 0,
        PRIMARY KEY (user_id, guild_id)
    );

    CREATE TABLE IF NOT EXISTS inventory (
        user_id TEXT NOT NULL,
        guild_id TEXT NOT NULL,
        item_id TEXT NOT NULL,
        acquired_at INTEGER NOT NULL DEFAULT 0,
        PRIMARY KEY (user_id, guild_id, item_id)
    );

    CREATE TABLE IF NOT EXISTS profile_settings (
        user_id TEXT NOT NULL,
        guild_id TEXT NOT NULL,
        active_theme TEXT NOT NULL DEFAULT 'default',
        PRIMARY KEY (user_id, guild_id)
    );

    CREATE TABLE IF NOT EXISTS ticket_config (
        guild_id TEXT PRIMARY KEY,
        staff_role_id TEXT NOT NULL,
        category_id TEXT NOT NULL,
        log_channel_id TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS level_roles (
        guild_id TEXT NOT NULL,
        level INTEGER NOT NULL,
        role_id TEXT NOT NULL,
        label TEXT NOT NULL,
        PRIMARY KEY (guild_id, level)
    );

    CREATE TABLE IF NOT EXISTS clock_channel (
        guild_id TEXT PRIMARY KEY,
        channel_id TEXT NOT NULL,
        label TEXT NOT NULL DEFAULT 'Lofi Radio'
    );

    CREATE TABLE IF NOT EXISTS creator_review_config (
        guild_id TEXT PRIMARY KEY,
        channel_id TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS creator_applications (
        guild_id TEXT NOT NULL,
        user_id TEXT NOT NULL,
        link TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'pending',
        submitted_at INTEGER NOT NULL DEFAULT 0,
        reviewed_by TEXT,
        reviewed_at INTEGER,
        PRIMARY KEY (guild_id, user_id)
    );

    CREATE TABLE IF NOT EXISTS automod_config (
        guild_id TEXT PRIMARY KEY,
        log_channel_id TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS tickets (
        guild_id TEXT NOT NULL,
        number INTEGER NOT NULL,
        user_id TEXT NOT NULL,
        channel_id TEXT NOT NULL,
        category TEXT,
        order_status TEXT,
        status TEXT NOT NULL DEFAULT 'open',
        created_at INTEGER NOT NULL DEFAULT 0,
        closed_at INTEGER,
        closed_by TEXT,
        PRIMARY KEY (guild_id, number)
    );

    CREATE TABLE IF NOT EXISTS mod_log_config (
        guild_id TEXT PRIMARY KEY,
        log_channel_id TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS mod_cases (
        guild_id TEXT NOT NULL,
        case_number INTEGER NOT NULL,
        type TEXT NOT NULL,
        user_id TEXT NOT NULL,
        moderator_id TEXT NOT NULL,
        reason TEXT NOT NULL DEFAULT 'No reason provided',
        duration_ms INTEGER,
        status TEXT NOT NULL DEFAULT 'active',
        created_at INTEGER NOT NULL DEFAULT 0,
        PRIMARY KEY (guild_id, case_number)
    );

    CREATE INDEX IF NOT EXISTS idx_mod_cases_user
        ON mod_cases (guild_id, user_id, type, status);

    CREATE TABLE IF NOT EXISTS suggestion_config (
        guild_id TEXT PRIMARY KEY,
        channel_id TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS suggestions (
        guild_id TEXT NOT NULL,
        number INTEGER NOT NULL,
        user_id TEXT NOT NULL,
        content TEXT NOT NULL,
        message_id TEXT,
        status TEXT NOT NULL DEFAULT 'pending',
        reviewed_by TEXT,
        reviewed_at INTEGER,
        created_at INTEGER NOT NULL DEFAULT 0,
        PRIMARY KEY (guild_id, number)
    );

    CREATE TABLE IF NOT EXISTS invite_uses (
        guild_id TEXT NOT NULL,
        invited_user_id TEXT NOT NULL,
        inviter_id TEXT,
        invite_code TEXT,
        joined_at INTEGER NOT NULL DEFAULT 0,
        left_at INTEGER,
        PRIMARY KEY (guild_id, invited_user_id)
    );

    CREATE INDEX IF NOT EXISTS idx_invite_uses_inviter
        ON invite_uses (guild_id, inviter_id, left_at);

    CREATE TABLE IF NOT EXISTS testimonial_config (
        guild_id TEXT PRIMARY KEY,
        channel_id TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS testimonials (
        guild_id TEXT NOT NULL,
        ticket_number INTEGER NOT NULL,
        user_id TEXT NOT NULL,
        category TEXT,
        rating INTEGER NOT NULL,
        content TEXT,
        created_at INTEGER NOT NULL DEFAULT 0,
        PRIMARY KEY (guild_id, ticket_number)
    );

    CREATE TABLE IF NOT EXISTS referral_milestones (
        guild_id TEXT NOT NULL,
        threshold INTEGER NOT NULL,
        reward INTEGER NOT NULL,
        label TEXT NOT NULL,
        PRIMARY KEY (guild_id, threshold)
    );

    CREATE TABLE IF NOT EXISTS referral_claims (
        guild_id TEXT NOT NULL,
        user_id TEXT NOT NULL,
        threshold INTEGER NOT NULL,
        claimed_at INTEGER NOT NULL DEFAULT 0,
        PRIMARY KEY (guild_id, user_id, threshold)
    );

    CREATE TABLE IF NOT EXISTS setup_log (
        guild_id TEXT NOT NULL,
        setup_key TEXT NOT NULL,
        last_run_at INTEGER NOT NULL DEFAULT 0,
        PRIMARY KEY (guild_id, setup_key)
    );

    CREATE TABLE IF NOT EXISTS service_pricing (
        guild_id TEXT NOT NULL,
        category_id TEXT NOT NULL,
        price TEXT NOT NULL,
        note TEXT,
        updated_at INTEGER NOT NULL DEFAULT 0,
        PRIMARY KEY (guild_id, category_id)
    );

    CREATE TABLE IF NOT EXISTS service_catalog_config (
        guild_id TEXT PRIMARY KEY,
        channel_id TEXT NOT NULL,
        message_id TEXT
    );

    CREATE TABLE IF NOT EXISTS levelup_config (
        guild_id TEXT PRIMARY KEY,
        channel_id TEXT NOT NULL
    );
`);

// Migrasi kolom: instalasi lama sudah punya tabel `tickets` dari sebelum
// kategori tiket ada, jadi CREATE TABLE IF NOT EXISTS di atas ga
// nambahin kolomnya. Cek dulu, tambahin kalau belum ada — data tiket
// lama tetap aman, cuma category-nya kosong (null) buat tiket lama.
const ticketColumns = db.prepare("PRAGMA table_info(tickets)").all().map(c => c.name);

if (!ticketColumns.includes("category")) {
    db.exec("ALTER TABLE tickets ADD COLUMN category TEXT");
    console.log("📦 Migrasi: kolom 'category' ditambahkan ke tabel tickets");
}

if (!ticketColumns.includes("order_status")) {
    db.exec("ALTER TABLE tickets ADD COLUMN order_status TEXT");
    console.log("📦 Migrasi: kolom 'order_status' ditambahkan ke tabel tickets");
}

// Migrasi: kolom unlimited di economy. Buat DB lama, kolom ini belum
// ada; nambahin kolom TIDAK ngubah baris member yang sudah ada
// (default 0 = nggak unlimited). Cek dulu biar aman kalau dijalankan
// berkali-kali.
const economyColumns = db.prepare("PRAGMA table_info(economy)").all().map(c => c.name);

if (!economyColumns.includes("unlimited")) {
    db.exec("ALTER TABLE economy ADD COLUMN unlimited INTEGER NOT NULL DEFAULT 0");
    console.log("📦 Migrasi: kolom 'unlimited' ditambahkan ke tabel economy");
}

// Migrasi: katalog role + badge yang bisa dibeli di shop.
// Data member lama nggak berubah — cuma tabel baru.
db.exec(`
    CREATE TABLE IF NOT EXISTS shop_roles (
        guild_id TEXT NOT NULL,
        item_id TEXT NOT NULL,
        role_id TEXT NOT NULL,
        name TEXT NOT NULL,
        emoji TEXT NOT NULL DEFAULT '',
        description TEXT NOT NULL DEFAULT '',
        price INTEGER NOT NULL DEFAULT 0,
        PRIMARY KEY (guild_id, item_id)
    );

    CREATE TABLE IF NOT EXISTS shop_badges (
        guild_id TEXT NOT NULL,
        item_id TEXT NOT NULL,
        name TEXT NOT NULL,
        emoji TEXT NOT NULL DEFAULT '',
        description TEXT NOT NULL DEFAULT '',
        price INTEGER NOT NULL DEFAULT 0,
        PRIMARY KEY (guild_id, item_id)
    );

    CREATE TABLE IF NOT EXISTS owned_badges (
        user_id TEXT NOT NULL,
        guild_id TEXT NOT NULL,
        item_id TEXT NOT NULL,
        acquired_at INTEGER NOT NULL DEFAULT 0,
        PRIMARY KEY (user_id, guild_id, item_id)
    );

    CREATE TABLE IF NOT EXISTS active_badge (
        user_id TEXT NOT NULL,
        guild_id TEXT NOT NULL,
        badge_id TEXT,
        PRIMARY KEY (user_id, guild_id)
    );
`);

// Pencatat aktivitas: hitungan chat per jam/channel (isi pesan nggak
// disimpen) sama Shards masuk/keluar per bulan. Bahan buat Wrapped,
// achievement, raid boss. WITHOUT ROWID biar nggak ada indeks kedua.
db.exec(`
    CREATE TABLE IF NOT EXISTS activity (
        guild_id TEXT NOT NULL,
        day INTEGER NOT NULL,
        user_id TEXT NOT NULL,
        hour INTEGER NOT NULL,
        channel_id TEXT NOT NULL,
        messages INTEGER NOT NULL DEFAULT 0,
        PRIMARY KEY (guild_id, day, user_id, hour, channel_id)
    ) WITHOUT ROWID;

    CREATE TABLE IF NOT EXISTS shards_flow (
        guild_id TEXT NOT NULL,
        user_id TEXT NOT NULL,
        month INTEGER NOT NULL,
        earned INTEGER NOT NULL DEFAULT 0,
        spent INTEGER NOT NULL DEFAULT 0,
        PRIMARY KEY (guild_id, user_id, month)
    ) WITHOUT ROWID;
`);

// Wrapped: hari terakhir member nge-post kartunya (jatah sekali sehari).
db.exec(`
    CREATE TABLE IF NOT EXISTS wrapped_posts (
        guild_id TEXT NOT NULL,
        user_id TEXT NOT NULL,
        last_day INTEGER NOT NULL,
        PRIMARY KEY (guild_id, user_id)
    ) WITHOUT ROWID;
`);

// Vexa inget lu: catatan per member dari obrolan mention + saklar
// pencatatan otomatis (nggak ada baris = nyala).
db.exec(`
    CREATE TABLE IF NOT EXISTS ai_memory (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        guild_id TEXT NOT NULL,
        user_id TEXT NOT NULL,
        text TEXT NOT NULL,
        source TEXT NOT NULL CHECK (source IN ('member', 'vexa')),
        created_at INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_ai_memory_user ON ai_memory (guild_id, user_id);

    CREATE TABLE IF NOT EXISTS ai_memory_settings (
        guild_id TEXT NOT NULL,
        user_id TEXT NOT NULL,
        auto_enabled INTEGER NOT NULL DEFAULT 1,
        PRIMARY KEY (guild_id, user_id)
    ) WITHOUT ROWID;
`);

// Mode vakum + onboarding: member baru (buat DM pengingat), hitungan
// harian buat laporan mingguan, status vakum, minggu laporan terakhir.
db.exec(`
    CREATE TABLE IF NOT EXISTS onboarding (
        guild_id TEXT NOT NULL,
        user_id TEXT NOT NULL,
        joined_at INTEGER NOT NULL,
        reminded_at INTEGER,
        verified_at INTEGER,
        PRIMARY KEY (guild_id, user_id)
    ) WITHOUT ROWID;

    CREATE TABLE IF NOT EXISTS server_daily (
        guild_id TEXT NOT NULL,
        day INTEGER NOT NULL,
        joins INTEGER NOT NULL DEFAULT 0,
        leaves INTEGER NOT NULL DEFAULT 0,
        verifies INTEGER NOT NULL DEFAULT 0,
        raid_kicks INTEGER NOT NULL DEFAULT 0,
        spam_bans INTEGER NOT NULL DEFAULT 0,
        PRIMARY KEY (guild_id, day)
    ) WITHOUT ROWID;

    CREATE TABLE IF NOT EXISTS away_mode (
        guild_id TEXT PRIMARY KEY,
        until_at INTEGER NOT NULL,
        started_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS weekly_report_log (
        guild_id TEXT PRIMARY KEY,
        week_key INTEGER NOT NULL,
        sent_at INTEGER NOT NULL
    );
`);

// Migrasi: streak daily terpanjang. Diisi dari streak yang ada sekarang,
// soalnya streak itu beneran pernah kejadian walaupun udah putus.
// Cuma jalan sekali (kolomnya dicek dulu).
const dailyColumns = db.prepare("PRAGMA table_info(daily)").all().map(c => c.name);

if (!dailyColumns.includes("best_streak")) {
    db.transaction(() => {
        db.exec("ALTER TABLE daily ADD COLUMN best_streak INTEGER NOT NULL DEFAULT 0");
        db.exec("UPDATE daily SET best_streak = streak");
    })();
    console.log("📦 Migrasi: kolom 'best_streak' ditambahkan ke tabel daily");
}

export default db;
