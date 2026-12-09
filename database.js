
const Database = require("better-sqlite3");

const db = new Database("jiscampus.db");

db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");

/* =====================================================
   USERS TABLE
===================================================== */

db.exec(`
    CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        email TEXT UNIQUE NOT NULL,
        student_id TEXT UNIQUE NOT NULL,
        password_hash TEXT NOT NULL,
        email_verified INTEGER DEFAULT 0,
        account_status TEXT DEFAULT 'pending',
        is_admin INTEGER DEFAULT 0,
        full_name TEXT,
        department TEXT,
        course TEXT,
        semester TEXT,
        section TEXT,
        bio TEXT,
        profile_picture TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
`);

/* =====================================================
   DATABASE MIGRATIONS
===================================================== */

// Add is_admin if it doesn't exist
try {
    db.exec(`
        ALTER TABLE users
        ADD COLUMN is_admin INTEGER DEFAULT 0
    `);
    console.log("Admin column added.");
} catch (error) {
    if (!error.message.includes("duplicate column name")) {
        console.error("Admin migration error:", error);
    }
}

// Add profile_picture if it doesn't exist
try {
    db.exec(`
        ALTER TABLE users
        ADD COLUMN profile_picture TEXT
    `);
    console.log("Profile picture column added.");
} catch (error) {
    if (!error.message.includes("duplicate column name")) {
        console.error("Profile picture migration error:", error);
    }
}

/* =====================================================
   POSTS TABLE
===================================================== */

db.exec(`
    CREATE TABLE IF NOT EXISTS posts (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        content TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,

        FOREIGN KEY (user_id)
            REFERENCES users(id)
            ON DELETE CASCADE
    );
`);

/* =====================================================
   POST LIKES TABLE
===================================================== */

db.exec(`
    CREATE TABLE IF NOT EXISTS post_likes (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        post_id INTEGER NOT NULL,
        user_id INTEGER NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,

        UNIQUE (post_id, user_id),

        FOREIGN KEY (post_id)
            REFERENCES posts(id)
            ON DELETE CASCADE,

        FOREIGN KEY (user_id)
            REFERENCES users(id)
            ON DELETE CASCADE
    );
`);

/* =====================================================
   POST COMMENTS TABLE
===================================================== */

db.exec(`
    CREATE TABLE IF NOT EXISTS post_comments (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        post_id INTEGER NOT NULL,
        user_id INTEGER NOT NULL,
        content TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,

        FOREIGN KEY (post_id)
            REFERENCES posts(id)
            ON DELETE CASCADE,

        FOREIGN KEY (user_id)
            REFERENCES users(id)
            ON DELETE CASCADE
    );
`);

/* =====================================================
   DATABASE INDEXES
===================================================== */

db.exec(`
    CREATE INDEX IF NOT EXISTS idx_posts_user_id
    ON posts(user_id);

    CREATE INDEX IF NOT EXISTS idx_posts_created_at
    ON posts(created_at);

    CREATE INDEX IF NOT EXISTS idx_post_likes_post_id
    ON post_likes(post_id);

    CREATE INDEX IF NOT EXISTS idx_post_likes_user_id
    ON post_likes(user_id);

    CREATE INDEX IF NOT EXISTS idx_post_comments_post_id
    ON post_comments(post_id);

    CREATE INDEX IF NOT EXISTS idx_post_comments_user_id
    ON post_comments(user_id);
`);

/* =====================================================
   DATABASE READY
===================================================== */

console.log("JIS Campus database connected.");
console.log("Users table ready.");
console.log("Posts table ready.");
console.log("Post likes table ready.");
console.log("Post comments table ready.");

module.exports = db;

// ==========================================
// JIS CAMPUS — ADDITIONAL FEATURE TABLES
// ==========================================

db.exec(`
    CREATE TABLE IF NOT EXISTS events (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT NOT NULL,
        description TEXT NOT NULL,
        event_date TEXT NOT NULL,
        event_time TEXT,
        location TEXT,
        created_by INTEGER NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (created_by) REFERENCES users(id)
            ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS clubs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        description TEXT,
        created_by INTEGER NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (created_by) REFERENCES users(id)
            ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS club_members (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        club_id INTEGER NOT NULL,
        user_id INTEGER NOT NULL,
        joined_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        UNIQUE (club_id, user_id),
        FOREIGN KEY (club_id) REFERENCES clubs(id)
            ON DELETE CASCADE,
        FOREIGN KEY (user_id) REFERENCES users(id)
            ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS lost_found (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT NOT NULL,
        description TEXT NOT NULL,
        item_type TEXT NOT NULL
            CHECK (item_type IN ('lost', 'found')),
        location TEXT,
        contact TEXT,
        status TEXT DEFAULT 'open',
        created_by INTEGER NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (created_by) REFERENCES users(id)
            ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS notifications (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        actor_id INTEGER,
        type TEXT NOT NULL,
        message TEXT NOT NULL,
        post_id INTEGER,
        is_read INTEGER DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id)
            ON DELETE CASCADE,
        FOREIGN KEY (actor_id) REFERENCES users(id)
            ON DELETE SET NULL,
        FOREIGN KEY (post_id) REFERENCES posts(id)
            ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_notifications_user
        ON notifications(user_id, is_read);

    CREATE INDEX IF NOT EXISTS idx_events_date
        ON events(event_date);
`);