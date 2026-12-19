function initializeSchema(db) {
    function addColumnIfMissing(table, column, definition) {
        const columns = db.prepare(`PRAGMA table_info(${table})`).all();
        if (!columns.some(col => col.name === column)) {
            db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
        }
    }

    /* =====================================================
       CORE TABLES (PRESERVED SCHEMA)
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
    `);

    /* =====================================================
       ADDITIVE, REPEATABLE MIGRATIONS
    ===================================================== */

    addColumnIfMissing("users", "is_admin", "INTEGER DEFAULT 0");
    addColumnIfMissing("users", "profile_picture", "TEXT");
    addColumnIfMissing("users", "cover_photo", "TEXT");
    addColumnIfMissing("users", "interests", "TEXT DEFAULT ''");
    addColumnIfMissing("users", "handle", "TEXT");
    addColumnIfMissing("users", "last_active_at", "INTEGER DEFAULT 0");
    addColumnIfMissing("users", "pref_visibility", "TEXT DEFAULT 'campus'");
    addColumnIfMissing("users", "pref_presence", "INTEGER DEFAULT 1");
    addColumnIfMissing("users", "pref_messages", "TEXT DEFAULT 'campus'");
    addColumnIfMissing("users", "pref_notifications", "INTEGER DEFAULT 1");
    addColumnIfMissing("users", "pref_reduced_motion", "INTEGER DEFAULT 0");

    addColumnIfMissing("posts", "image_url", "TEXT");
    addColumnIfMissing("posts", "post_type", "TEXT DEFAULT 'post'");
    addColumnIfMissing("posts", "video_url", "TEXT");
    addColumnIfMissing("posts", "attachment_url", "TEXT");
    addColumnIfMissing("posts", "attachment_name", "TEXT");
    addColumnIfMissing("posts", "attachment_size", "INTEGER DEFAULT 0");
    addColumnIfMissing("posts", "attachment_mime", "TEXT");
    addColumnIfMissing("posts", "study_subject", "TEXT");
    addColumnIfMissing("posts", "share_count", "INTEGER DEFAULT 0");
    addColumnIfMissing("posts", "edited_at", "DATETIME");

    addColumnIfMissing("clubs", "status", "TEXT NOT NULL DEFAULT 'approved'");
    addColumnIfMissing("clubs", "category", "TEXT DEFAULT 'General'");
    addColumnIfMissing("clubs", "accent_color", "TEXT DEFAULT '#5849E8'");
    addColumnIfMissing("clubs", "members_can_post", "INTEGER DEFAULT 0");
    addColumnIfMissing("clubs", "updated_at", "DATETIME");

    addColumnIfMissing("club_members", "role", "TEXT NOT NULL DEFAULT 'member'");
    addColumnIfMissing("club_members", "status", "TEXT NOT NULL DEFAULT 'approved'");

    db.exec(`
        CREATE TABLE IF NOT EXISTS sessions (
            token TEXT PRIMARY KEY,
            user_id INTEGER NOT NULL,
            remember_me INTEGER DEFAULT 0,
            expires_at INTEGER NOT NULL,
            created_at INTEGER NOT NULL,
            FOREIGN KEY (user_id) REFERENCES users(id)
                ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS onboarding_grants (
            token TEXT PRIMARY KEY,
            user_id INTEGER NOT NULL,
            expires_at INTEGER NOT NULL,
            created_at INTEGER NOT NULL,
            FOREIGN KEY (user_id) REFERENCES users(id)
                ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS password_resets (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            code_hash TEXT NOT NULL,
            attempts INTEGER DEFAULT 0,
            expires_at INTEGER NOT NULL,
            used INTEGER DEFAULT 0,
            created_at INTEGER NOT NULL,
            FOREIGN KEY (user_id) REFERENCES users(id)
                ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS event_rsvps (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            event_id INTEGER NOT NULL,
            user_id INTEGER NOT NULL,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            UNIQUE (event_id, user_id),
            FOREIGN KEY (event_id) REFERENCES events(id)
                ON DELETE CASCADE,
            FOREIGN KEY (user_id) REFERENCES users(id)
                ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS saved_posts (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            post_id INTEGER NOT NULL,
            user_id INTEGER NOT NULL,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            UNIQUE (post_id, user_id),
            FOREIGN KEY (post_id) REFERENCES posts(id)
                ON DELETE CASCADE,
            FOREIGN KEY (user_id) REFERENCES users(id)
                ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS student_reviews (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL UNIQUE,
            rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
            title TEXT,
            body TEXT NOT NULL,
            public_consent INTEGER NOT NULL DEFAULT 0 CHECK (public_consent IN (0, 1)),
            status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'withdrawn')),
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users(id)
                ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS friendships (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            requester_id INTEGER NOT NULL,
            addressee_id INTEGER NOT NULL,
            status TEXT NOT NULL CHECK (status IN ('pending', 'accepted')),
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            UNIQUE (requester_id, addressee_id),
            FOREIGN KEY (requester_id) REFERENCES users(id)
                ON DELETE CASCADE,
            FOREIGN KEY (addressee_id) REFERENCES users(id)
                ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS user_blocks (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            blocker_id INTEGER NOT NULL,
            blocked_id INTEGER NOT NULL,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            UNIQUE (blocker_id, blocked_id),
            FOREIGN KEY (blocker_id) REFERENCES users(id)
                ON DELETE CASCADE,
            FOREIGN KEY (blocked_id) REFERENCES users(id)
                ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS conversations (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            kind TEXT NOT NULL CHECK (kind IN ('direct', 'group')),
            direct_key TEXT UNIQUE,
            name TEXT,
            avatar_color TEXT,
            created_by INTEGER,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (created_by) REFERENCES users(id)
                ON DELETE SET NULL
        );

        CREATE TABLE IF NOT EXISTS conversation_members (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            conversation_id INTEGER NOT NULL,
            user_id INTEGER NOT NULL,
            role TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('owner', 'member')),
            last_read_message_id INTEGER DEFAULT 0,
            joined_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            UNIQUE (conversation_id, user_id),
            FOREIGN KEY (conversation_id) REFERENCES conversations(id)
                ON DELETE CASCADE,
            FOREIGN KEY (user_id) REFERENCES users(id)
                ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS messages (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            conversation_id INTEGER NOT NULL,
            sender_id INTEGER NOT NULL,
            body TEXT NOT NULL,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (conversation_id) REFERENCES conversations(id)
                ON DELETE CASCADE,
            FOREIGN KEY (sender_id) REFERENCES users(id)
                ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS stories (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            media_url TEXT NOT NULL,
            media_type TEXT NOT NULL CHECK (media_type IN ('image', 'video')),
            caption TEXT DEFAULT '',
            created_at INTEGER NOT NULL,
            expires_at INTEGER NOT NULL,
            FOREIGN KEY (user_id) REFERENCES users(id)
                ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS story_views (
            story_id INTEGER NOT NULL,
            viewer_id INTEGER NOT NULL,
            viewed_at INTEGER NOT NULL,
            PRIMARY KEY (story_id, viewer_id),
            FOREIGN KEY (story_id) REFERENCES stories(id)
                ON DELETE CASCADE,
            FOREIGN KEY (viewer_id) REFERENCES users(id)
                ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS campus_files (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            post_id INTEGER,
            title TEXT NOT NULL,
            subject TEXT DEFAULT '',
            file_url TEXT NOT NULL,
            original_name TEXT NOT NULL,
            mime_type TEXT NOT NULL,
            size_bytes INTEGER NOT NULL DEFAULT 0,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users(id)
                ON DELETE CASCADE,
            FOREIGN KEY (post_id) REFERENCES posts(id)
                ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS marketplace_listings (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            seller_id INTEGER NOT NULL,
            title TEXT NOT NULL,
            description TEXT NOT NULL,
            price_inr INTEGER NOT NULL DEFAULT 0,
            is_free INTEGER NOT NULL DEFAULT 0,
            category TEXT NOT NULL,
            condition TEXT NOT NULL DEFAULT 'Good',
            image_url TEXT,
            status TEXT NOT NULL DEFAULT 'available' CHECK (status IN ('available', 'sold')),
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (seller_id) REFERENCES users(id)
                ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS club_channels (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            club_id INTEGER NOT NULL,
            name TEXT NOT NULL,
            description TEXT DEFAULT '',
            posting_mode TEXT NOT NULL DEFAULT 'all_members' CHECK (posting_mode IN ('creator_only', 'all_members')),
            created_by INTEGER NOT NULL,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (club_id) REFERENCES clubs(id)
                ON DELETE CASCADE,
            FOREIGN KEY (created_by) REFERENCES users(id)
                ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS club_channel_messages (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            channel_id INTEGER NOT NULL,
            sender_id INTEGER NOT NULL,
            content TEXT NOT NULL,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (channel_id) REFERENCES club_channels(id)
                ON DELETE CASCADE,
            FOREIGN KEY (sender_id) REFERENCES users(id)
                ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS club_posts (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            club_id INTEGER NOT NULL,
            author_id INTEGER NOT NULL,
            content TEXT NOT NULL,
            image_url TEXT,
            visibility TEXT NOT NULL DEFAULT 'public' CHECK (visibility IN ('public', 'members')),
            pinned INTEGER NOT NULL DEFAULT 0,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (club_id) REFERENCES clubs(id)
                ON DELETE CASCADE,
            FOREIGN KEY (author_id) REFERENCES users(id)
                ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS club_post_likes (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            club_post_id INTEGER NOT NULL,
            user_id INTEGER NOT NULL,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            UNIQUE (club_post_id, user_id),
            FOREIGN KEY (club_post_id) REFERENCES club_posts(id)
                ON DELETE CASCADE,
            FOREIGN KEY (user_id) REFERENCES users(id)
                ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS club_post_comments (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            club_post_id INTEGER NOT NULL,
            user_id INTEGER NOT NULL,
            content TEXT NOT NULL,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (club_post_id) REFERENCES club_posts(id)
                ON DELETE CASCADE,
            FOREIGN KEY (user_id) REFERENCES users(id)
                ON DELETE CASCADE
        );

        CREATE INDEX IF NOT EXISTS idx_posts_user_id ON posts(user_id);
        CREATE INDEX IF NOT EXISTS idx_posts_created_at ON posts(created_at);
        CREATE INDEX IF NOT EXISTS idx_post_likes_post_id ON post_likes(post_id);
        CREATE INDEX IF NOT EXISTS idx_post_likes_user_id ON post_likes(user_id);
        CREATE INDEX IF NOT EXISTS idx_post_comments_post_id ON post_comments(post_id);
        CREATE INDEX IF NOT EXISTS idx_post_comments_user_id ON post_comments(user_id);
        CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id, is_read);
        CREATE INDEX IF NOT EXISTS idx_events_date ON events(event_date);
        CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);
        CREATE INDEX IF NOT EXISTS idx_sessions_expires ON sessions(expires_at);
        CREATE INDEX IF NOT EXISTS idx_event_rsvps_event ON event_rsvps(event_id);
        CREATE INDEX IF NOT EXISTS idx_event_rsvps_user ON event_rsvps(user_id);
        CREATE INDEX IF NOT EXISTS idx_saved_posts_user ON saved_posts(user_id, created_at);
        CREATE INDEX IF NOT EXISTS idx_student_reviews_status ON student_reviews(status, updated_at);
        CREATE INDEX IF NOT EXISTS idx_friendships_requester ON friendships(requester_id, status);
        CREATE INDEX IF NOT EXISTS idx_friendships_addressee ON friendships(addressee_id, status);
        CREATE INDEX IF NOT EXISTS idx_user_blocks_pair ON user_blocks(blocker_id, blocked_id);
        CREATE INDEX IF NOT EXISTS idx_conv_members_user ON conversation_members(user_id, conversation_id);
        CREATE INDEX IF NOT EXISTS idx_messages_conv ON messages(conversation_id, id);
        CREATE INDEX IF NOT EXISTS idx_stories_expires ON stories(expires_at, user_id);
        CREATE INDEX IF NOT EXISTS idx_campus_files_created ON campus_files(created_at DESC);
        CREATE INDEX IF NOT EXISTS idx_marketplace_status ON marketplace_listings(status, category, created_at DESC);
        CREATE INDEX IF NOT EXISTS idx_clubs_status ON clubs(status, created_at DESC);
        CREATE INDEX IF NOT EXISTS idx_club_members_lookup ON club_members(club_id, status, user_id);
        CREATE INDEX IF NOT EXISTS idx_club_channels_club ON club_channels(club_id, id);
        CREATE INDEX IF NOT EXISTS idx_club_channel_msgs ON club_channel_messages(channel_id, id);
        CREATE INDEX IF NOT EXISTS idx_club_posts_club ON club_posts(club_id, pinned DESC, created_at DESC);
        CREATE INDEX IF NOT EXISTS idx_club_post_likes_post ON club_post_likes(club_post_id);
        CREATE INDEX IF NOT EXISTS idx_club_post_comments_post ON club_post_comments(club_post_id);
        CREATE TABLE IF NOT EXISTS auth_challenges (
            kind TEXT NOT NULL,
            email TEXT NOT NULL,
            state TEXT NOT NULL,
            PRIMARY KEY (kind, email)
        );
        CREATE TABLE IF NOT EXISTS upload_objects (
            path TEXT PRIMARY KEY,
            size INTEGER NOT NULL
        );
        CREATE TABLE IF NOT EXISTS upload_chunks (
            path TEXT NOT NULL REFERENCES upload_objects(path) ON DELETE CASCADE,
            part INTEGER NOT NULL,
            data BLOB NOT NULL,
            PRIMARY KEY (path, part)
        );
        CREATE TABLE IF NOT EXISTS app_schema (
            id INTEGER PRIMARY KEY CHECK (id = 1),
            version INTEGER NOT NULL
        );
        INSERT OR IGNORE INTO app_schema (id, version) VALUES (1, 1);
    `);

}

module.exports = { initializeSchema };
