const path = require("path");

module.exports = function attachClubRoutes(app, deps) {
    const {
        db,
        requireLogin,
        requireAdmin,
        normalizeTimestamp,
        safeUnlink,
        persistUpload,
        UPLOADS_DIR,
        runSingleUpload,
        postUpload
    } = deps;

    function getMembership(clubId, userId) {
        return db.prepare(
            "SELECT * FROM club_members WHERE club_id = ? AND user_id = ?"
        ).get(clubId, userId);
    }

    function isCreator(club, userId) {
        return Number(club.created_by) === Number(userId);
    }

    function isApprovedMember(club, userId) {
        if (isCreator(club, userId)) return true;
        const m = getMembership(club.id, userId);
        return Boolean(m && m.status === "approved");
    }

    function countApprovedMembers(clubId) {
        return Number(
            db.prepare(
                "SELECT COUNT(*) AS count FROM club_members WHERE club_id = ? AND status = 'approved'"
            ).get(clubId).count || 0
        );
    }

    function hydrateClubSummary(row, viewerId) {
        const myMembership = getMembership(row.id, viewerId);
        const creator = Number(row.created_by) === Number(viewerId);
        const myStatus = creator ? "approved" : (myMembership ? myMembership.status : null);
        const myRole = creator ? "creator" : (myMembership ? myMembership.role : null);
        return {
            id: row.id,
            name: row.name,
            description: row.description || "",
            category: row.category || "General",
            accent_color: row.accent_color || "#5849E8",
            status: row.status || "approved",
            members_can_post: Boolean(row.members_can_post),
            created_by: row.created_by,
            creator_name: row.creator_name || "JIS Student",
            creator_department: row.creator_department || "",
            creator_picture: row.creator_picture || null,
            created_at: normalizeTimestamp(row.created_at),
            member_count: Number(row.member_count || 0),
            pending_request_count: creator ? Number(row.pending_request_count || 0) : 0,
            channel_count: Number(row.channel_count || 0),
            post_count: Number(row.post_count || 0),
            joined: myStatus === "approved",
            my_membership_status: myStatus,
            my_role: myRole,
            is_creator: creator
        };
    }

    /* -------------------------------------------------
       LIST & CREATE CLUBS
    ------------------------------------------------- */
    app.get("/api/clubs", requireLogin, (req, res) => {
        try {
            const viewerId = req.userSession.userId;
            const rows = db.prepare(`
                SELECT c.*,
                    u.full_name AS creator_name,
                    u.department AS creator_department,
                    u.profile_picture AS creator_picture,
                    (SELECT COUNT(*) FROM club_members cm WHERE cm.club_id = c.id AND cm.status = 'approved') AS member_count,
                    (SELECT COUNT(*) FROM club_members cm WHERE cm.club_id = c.id AND cm.status = 'pending') AS pending_request_count,
                    (SELECT COUNT(*) FROM club_channels cc WHERE cc.club_id = c.id) AS channel_count,
                    (SELECT COUNT(*) FROM club_posts cp WHERE cp.club_id = c.id) AS post_count
                FROM clubs c
                LEFT JOIN users u ON u.id = c.created_by
                WHERE c.status = 'approved' OR c.created_by = ?
                ORDER BY
                    CASE WHEN c.status = 'approved' THEN 0 ELSE 1 END,
                    member_count DESC,
                    c.created_at DESC
            `).all(viewerId);

            return res.json({
                success: true,
                clubs: rows.map(r => hydrateClubSummary(r, viewerId))
            });
        } catch (error) {
            console.error("Clubs error:", error.message);
            return res.status(500).json({ success: false, message: "Could not load clubs." });
        }
    });

    app.post("/api/clubs", requireLogin, (req, res) => {
        try {
            const name = String(req.body.name || "").trim();
            const description = String(req.body.description || "").trim();
            const category = String(req.body.category || "General").trim() || "General";
            const accentColor = /^#[0-9A-Fa-f]{6}$/.test(String(req.body.accent_color || ""))
                ? String(req.body.accent_color)
                : "#5849E8";

            if (!name || name.length < 2) {
                return res.status(400).json({ success: false, message: "Club name must be at least 2 characters." });
            }
            if (name.length > 80) {
                return res.status(400).json({ success: false, message: "Club name cannot exceed 80 characters." });
            }
            if (description.length > 600) {
                return res.status(400).json({ success: false, message: "Description cannot exceed 600 characters." });
            }

            const result = db.prepare(`
                INSERT INTO clubs (name, description, category, accent_color, status, members_can_post, created_by, updated_at)
                VALUES (?, ?, ?, ?, 'pending', 0, ?, CURRENT_TIMESTAMP)
            `).run(name, description, category, accentColor, req.userSession.userId);

            const clubId = Number(result.lastInsertRowid);
            db.prepare(`
                INSERT OR IGNORE INTO club_members (club_id, user_id, role, status)
                VALUES (?, ?, 'creator', 'approved')
            `).run(clubId, req.userSession.userId);

            return res.status(201).json({
                success: true,
                clubId,
                status: "pending",
                message: "Club proposal submitted for admin approval."
            });
        } catch (error) {
            console.error("Create club error:", error.message);
            return res.status(500).json({ success: false, message: "Could not create club." });
        }
    });

    /* -------------------------------------------------
       ADMIN CLUB MODERATION
    ------------------------------------------------- */
    app.get("/api/admin/clubs", requireAdmin, (req, res) => {
        try {
            const status = String(req.query.status || "pending").toLowerCase();
            const allowed = new Set(["pending", "approved", "rejected", "all"]);
            const filterStatus = allowed.has(status) ? status : "pending";

            const rows = db.prepare(`
                SELECT c.*,
                    u.full_name AS creator_name,
                    u.email AS creator_email,
                    u.department AS creator_department,
                    (SELECT COUNT(*) FROM club_members cm WHERE cm.club_id = c.id AND cm.status = 'approved') AS member_count,
                    (SELECT COUNT(*) FROM club_channels cc WHERE cc.club_id = c.id) AS channel_count
                FROM clubs c
                LEFT JOIN users u ON u.id = c.created_by
                ${filterStatus === "all" ? "" : "WHERE c.status = ?"}
                ORDER BY
                    CASE c.status WHEN 'pending' THEN 0 WHEN 'approved' THEN 1 ELSE 2 END,
                    c.created_at DESC
            `).all(...(filterStatus === "all" ? [] : [filterStatus]));

            const counts = db.prepare(`
                SELECT
                    SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) AS pending,
                    SUM(CASE WHEN status = 'approved' THEN 1 ELSE 0 END) AS approved,
                    SUM(CASE WHEN status = 'rejected' THEN 1 ELSE 0 END) AS rejected
                FROM clubs
            `).get();

            return res.json({
                success: true,
                clubs: rows.map(r => ({
                    ...r,
                    created_at: normalizeTimestamp(r.created_at),
                    member_count: Number(r.member_count || 0),
                    channel_count: Number(r.channel_count || 0)
                })),
                counts: {
                    pending: Number(counts.pending || 0),
                    approved: Number(counts.approved || 0),
                    rejected: Number(counts.rejected || 0)
                }
            });
        } catch (error) {
            console.error("Admin clubs error:", error.message);
            return res.status(500).json({ success: false, message: "Could not load clubs for moderation." });
        }
    });

    app.patch("/api/admin/clubs/:id/status", requireAdmin, (req, res) => {
        try {
            const clubId = Number(req.params.id);
            const nextStatus = String(req.body.status || "").toLowerCase();
            if (!Number.isInteger(clubId) || clubId <= 0) {
                return res.status(400).json({ success: false, message: "Invalid club ID." });
            }
            if (!["approved", "rejected"].includes(nextStatus)) {
                return res.status(400).json({ success: false, message: "Status must be approved or rejected." });
            }

            const club = db.prepare("SELECT * FROM clubs WHERE id = ?").get(clubId);
            if (!club) {
                return res.status(404).json({ success: false, message: "Club not found." });
            }

            db.prepare(
                "UPDATE clubs SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?"
            ).run(nextStatus, clubId);

            if (nextStatus === "approved") {
                db.prepare(`
                    INSERT OR IGNORE INTO club_members (club_id, user_id, role, status)
                    VALUES (?, ?, 'creator', 'approved')
                `).run(clubId, club.created_by);

                const existingChannels = Number(
                    db.prepare("SELECT COUNT(*) AS count FROM club_channels WHERE club_id = ?").get(clubId).count || 0
                );
                if (existingChannels === 0) {
                    db.prepare(`
                        INSERT INTO club_channels (club_id, name, description, posting_mode, created_by)
                        VALUES (?, 'Announcements', 'Official updates from the club creator', 'creator_only', ?)
                    `).run(clubId, club.created_by);
                    db.prepare(`
                        INSERT INTO club_channels (club_id, name, description, posting_mode, created_by)
                        VALUES (?, 'General Chat', 'Open discussion for approved club members', 'all_members', ?)
                    `).run(clubId, club.created_by);
                }

                db.prepare(`
                    INSERT INTO notifications (user_id, actor_id, type, message)
                    VALUES (?, ?, 'club', ?)
                `).run(club.created_by, req.userSession.userId, `Your club "${club.name}" was approved! You can now manage sub-groups and members.`);
            } else {
                db.prepare(`
                    INSERT INTO notifications (user_id, actor_id, type, message)
                    VALUES (?, ?, 'club', ?)
                `).run(club.created_by, req.userSession.userId, `Your club proposal "${club.name}" was declined by campus administration.`);
            }

            return res.json({ success: true, clubId, status: nextStatus });
        } catch (error) {
            console.error("Admin update club status error:", error.message);
            return res.status(500).json({ success: false, message: "Could not update club status." });
        }
    });

    /* -------------------------------------------------
       CLUB DETAIL, SETTINGS & DELETE
    ------------------------------------------------- */
    app.get("/api/clubs/:id", requireLogin, (req, res) => {
        try {
            const clubId = Number(req.params.id);
            const viewerId = req.userSession.userId;
            if (!Number.isInteger(clubId) || clubId <= 0) {
                return res.status(400).json({ success: false, message: "Invalid club ID." });
            }

            const row = db.prepare(`
                SELECT c.*,
                    u.full_name AS creator_name,
                    u.department AS creator_department,
                    u.profile_picture AS creator_picture,
                    (SELECT COUNT(*) FROM club_members cm WHERE cm.club_id = c.id AND cm.status = 'approved') AS member_count,
                    (SELECT COUNT(*) FROM club_members cm WHERE cm.club_id = c.id AND cm.status = 'pending') AS pending_request_count,
                    (SELECT COUNT(*) FROM club_channels cc WHERE cc.club_id = c.id) AS channel_count,
                    (SELECT COUNT(*) FROM club_posts cp WHERE cp.club_id = c.id) AS post_count
                FROM clubs c
                LEFT JOIN users u ON u.id = c.created_by
                WHERE c.id = ?
            `).get(clubId);

            if (!row) {
                return res.status(404).json({ success: false, message: "Club not found." });
            }

            if (row.status !== "approved" && !isCreator(row, viewerId) && !req.userSession.isAdmin) {
                return res.status(403).json({ success: false, message: "This club is pending admin approval." });
            }

            const club = hydrateClubSummary(row, viewerId);
            const memberAccess = isApprovedMember(row, viewerId);

            const members = db.prepare(`
                SELECT u.id, u.full_name, u.department, u.course, u.semester, u.profile_picture, cm.role, cm.status, cm.joined_at
                FROM club_members cm
                INNER JOIN users u ON u.id = cm.user_id
                WHERE cm.club_id = ? AND cm.status = 'approved' AND u.account_status = 'approved'
                ORDER BY CASE WHEN cm.role = 'creator' THEN 0 ELSE 1 END, u.full_name ASC
            `).all(clubId).map(m => ({ ...m, joined_at: normalizeTimestamp(m.joined_at) }));

            const pendingRequests = isCreator(row, viewerId)
                ? db.prepare(`
                    SELECT u.id, u.full_name, u.department, u.course, u.semester, u.profile_picture, cm.joined_at AS requested_at
                    FROM club_members cm
                    INNER JOIN users u ON u.id = cm.user_id
                    WHERE cm.club_id = ? AND cm.status = 'pending' AND u.account_status = 'approved'
                    ORDER BY cm.joined_at ASC
                `).all(clubId).map(r => ({ ...r, requested_at: normalizeTimestamp(r.requested_at) }))
                : [];

            const channels = memberAccess
                ? db.prepare(`
                    SELECT cc.*,
                        (SELECT COUNT(*) FROM club_channel_messages m WHERE m.channel_id = cc.id) AS message_count,
                        (SELECT m.content FROM club_channel_messages m WHERE m.channel_id = cc.id ORDER BY m.id DESC LIMIT 1) AS last_message
                    FROM club_channels cc
                    WHERE cc.club_id = ?
                    ORDER BY CASE WHEN cc.posting_mode = 'creator_only' THEN 0 ELSE 1 END, cc.id ASC
                `).all(clubId).map(ch => ({ ...ch, created_at: normalizeTimestamp(ch.created_at) }))
                : [];

            return res.json({
                success: true,
                club,
                members,
                pendingRequests,
                channels
            });
        } catch (error) {
            console.error("Club detail error:", error.message);
            return res.status(500).json({ success: false, message: "Could not load club workspace." });
        }
    });

    app.patch("/api/clubs/:id", requireLogin, (req, res) => {
        try {
            const clubId = Number(req.params.id);
            const club = db.prepare("SELECT * FROM clubs WHERE id = ?").get(clubId);
            if (!club) return res.status(404).json({ success: false, message: "Club not found." });
            if (!isCreator(club, req.userSession.userId)) {
                return res.status(403).json({ success: false, message: "Only the club creator can edit club settings." });
            }

            const name = req.body.name !== undefined ? String(req.body.name).trim() : club.name;
            const description = req.body.description !== undefined ? String(req.body.description).trim() : club.description;
            const category = req.body.category !== undefined ? (String(req.body.category).trim() || "General") : club.category;
            const accentColor = req.body.accent_color !== undefined && /^#[0-9A-Fa-f]{6}$/.test(String(req.body.accent_color))
                ? String(req.body.accent_color)
                : club.accent_color;
            const membersCanPost = req.body.members_can_post !== undefined
                ? (req.body.members_can_post ? 1 : 0)
                : Number(club.members_can_post || 0);

            if (!name || name.length < 2 || name.length > 80) {
                return res.status(400).json({ success: false, message: "Club name must be 2–80 characters." });
            }

            db.prepare(`
                UPDATE clubs
                SET name = ?, description = ?, category = ?, accent_color = ?, members_can_post = ?, updated_at = CURRENT_TIMESTAMP
                WHERE id = ?
            `).run(name, description, category, accentColor, membersCanPost, clubId);

            return res.json({ success: true });
        } catch (error) {
            console.error("Update club error:", error.message);
            return res.status(500).json({ success: false, message: "Could not update club." });
        }
    });

    app.delete("/api/clubs/:id", requireLogin, (req, res) => {
        try {
            const clubId = Number(req.params.id);
            const club = db.prepare("SELECT * FROM clubs WHERE id = ?").get(clubId);
            if (!club) return res.status(404).json({ success: false, message: "Club not found." });
            if (!isCreator(club, req.userSession.userId) && !req.userSession.isAdmin) {
                return res.status(403).json({ success: false, message: "Not allowed." });
            }

            const mediaRows = db.prepare("SELECT image_url FROM club_posts WHERE club_id = ? AND image_url IS NOT NULL").all(clubId);
            db.prepare("DELETE FROM clubs WHERE id = ?").run(clubId);
            for (const m of mediaRows) {
                if (m.image_url) safeUnlink(path.join(UPLOADS_DIR, "posts", path.basename(m.image_url)));
            }
            return res.json({ success: true });
        } catch (error) {
            console.error("Delete club error:", error.message);
            return res.status(500).json({ success: false, message: "Could not delete club." });
        }
    });

    /* -------------------------------------------------
       JOIN REQUESTS & CREATOR-ONLY MEMBER MANAGEMENT
    ------------------------------------------------- */
    app.post("/api/clubs/:id/join", requireLogin, (req, res) => {
        try {
            const clubId = Number(req.params.id);
            const userId = req.userSession.userId;
            if (!Number.isInteger(clubId) || clubId <= 0) {
                return res.status(400).json({ success: false, message: "Invalid club ID." });
            }

            const club = db.prepare("SELECT * FROM clubs WHERE id = ?").get(clubId);
            if (!club) return res.status(404).json({ success: false, message: "Club not found." });
            if (club.status !== "approved") {
                return res.status(403).json({ success: false, message: "Club must be approved by an admin before accepting members." });
            }
            if (isCreator(club, userId)) {
                return res.status(400).json({ success: false, message: "Club creators are permanent members of their club." });
            }

            const existing = getMembership(clubId, userId);
            let nextStatus = null;
            if (existing) {
                db.prepare("DELETE FROM club_members WHERE club_id = ? AND user_id = ?").run(clubId, userId);
                nextStatus = null;
            } else {
                db.prepare(
                    "INSERT INTO club_members (club_id, user_id, role, status) VALUES (?, ?, 'member', 'pending')"
                ).run(clubId, userId);
                nextStatus = "pending";

                const actorName = req.userSession.user.full_name || "A student";
                db.prepare(`
                    INSERT INTO notifications (user_id, actor_id, type, message)
                    VALUES (?, ?, 'club_request', ?)
                `).run(club.created_by, userId, `${actorName} requested to join "${club.name}".`);
            }

            return res.json({
                success: true,
                status: nextStatus,
                joined: nextStatus === "approved",
                member_count: countApprovedMembers(clubId)
            });
        } catch (error) {
            console.error("Join club error:", error.message);
            return res.status(500).json({ success: false, message: "Could not update club membership." });
        }
    });

    app.get("/api/clubs/:id/requests", requireLogin, (req, res) => {
        try {
            const clubId = Number(req.params.id);
            const club = db.prepare("SELECT * FROM clubs WHERE id = ?").get(clubId);
            if (!club) return res.status(404).json({ success: false, message: "Club not found." });
            if (!isCreator(club, req.userSession.userId)) {
                return res.status(403).json({ success: false, message: "Only the club creator can view join requests." });
            }

            const requests = db.prepare(`
                SELECT u.id, u.full_name, u.department, u.course, u.semester, u.profile_picture, cm.joined_at AS requested_at
                FROM club_members cm
                INNER JOIN users u ON u.id = cm.user_id
                WHERE cm.club_id = ? AND cm.status = 'pending' AND u.account_status = 'approved'
                ORDER BY cm.joined_at ASC
            `).all(clubId).map(r => ({ ...r, requested_at: normalizeTimestamp(r.requested_at) }));

            return res.json({ success: true, requests });
        } catch (error) {
            console.error("Club requests error:", error.message);
            return res.status(500).json({ success: false, message: "Could not load join requests." });
        }
    });

    app.post("/api/clubs/:id/requests/:userId", requireLogin, (req, res) => {
        try {
            const clubId = Number(req.params.id);
            const targetUserId = Number(req.params.userId);
            const action = String(req.body.action || "").toLowerCase();
            if (!["approve", "decline"].includes(action)) {
                return res.status(400).json({ success: false, message: "Action must be approve or decline." });
            }

            const club = db.prepare("SELECT * FROM clubs WHERE id = ?").get(clubId);
            if (!club) return res.status(404).json({ success: false, message: "Club not found." });
            if (!isCreator(club, req.userSession.userId)) {
                return res.status(403).json({ success: false, message: "Only the club creator can review join requests." });
            }

            const pending = getMembership(clubId, targetUserId);
            if (!pending || pending.status !== "pending") {
                return res.status(404).json({ success: false, message: "Pending join request not found." });
            }

            if (action === "approve") {
                db.prepare("UPDATE club_members SET status = 'approved' WHERE club_id = ? AND user_id = ?").run(clubId, targetUserId);
                db.prepare(`
                    INSERT INTO notifications (user_id, actor_id, type, message)
                    VALUES (?, ?, 'club_approved', ?)
                `).run(targetUserId, req.userSession.userId, `You were approved to join "${club.name}".`);
            } else {
                db.prepare("DELETE FROM club_members WHERE club_id = ? AND user_id = ?").run(clubId, targetUserId);
            }

            return res.json({
                success: true,
                action,
                member_count: countApprovedMembers(clubId)
            });
        } catch (error) {
            console.error("Review join request error:", error.message);
            return res.status(500).json({ success: false, message: "Could not process join request." });
        }
    });

    app.post("/api/clubs/:id/members", requireLogin, (req, res) => {
        try {
            const clubId = Number(req.params.id);
            const targetUserId = Number(req.body.userId);
            const club = db.prepare("SELECT * FROM clubs WHERE id = ?").get(clubId);
            if (!club) return res.status(404).json({ success: false, message: "Club not found." });
            if (club.status !== "approved") {
                return res.status(403).json({ success: false, message: "Club must be approved before adding members." });
            }
            if (!isCreator(club, req.userSession.userId)) {
                return res.status(403).json({ success: false, message: "Only the club creator can directly add members." });
            }

            const student = db.prepare(
                "SELECT id, full_name FROM users WHERE id = ? AND account_status = 'approved'"
            ).get(targetUserId);
            if (!student) {
                return res.status(404).json({ success: false, message: "Approved student not found." });
            }

            db.prepare(`
                INSERT INTO club_members (club_id, user_id, role, status)
                VALUES (?, ?, 'member', 'approved')
                ON CONFLICT(club_id, user_id) DO UPDATE SET status = 'approved'
            `).run(clubId, targetUserId);

            if (targetUserId !== req.userSession.userId) {
                db.prepare(`
                    INSERT INTO notifications (user_id, actor_id, type, message)
                    VALUES (?, ?, 'club_approved', ?)
                `).run(targetUserId, req.userSession.userId, `You were added to "${club.name}".`);
            }

            return res.json({ success: true, member_count: countApprovedMembers(clubId) });
        } catch (error) {
            console.error("Add club member error:", error.message);
            return res.status(500).json({ success: false, message: "Could not add member." });
        }
    });

    app.delete("/api/clubs/:id/members/:userId", requireLogin, (req, res) => {
        try {
            const clubId = Number(req.params.id);
            const targetUserId = Number(req.params.userId);
            const club = db.prepare("SELECT * FROM clubs WHERE id = ?").get(clubId);
            if (!club) return res.status(404).json({ success: false, message: "Club not found." });
            if (Number(club.created_by) === targetUserId) {
                return res.status(400).json({ success: false, message: "Cannot remove the club creator." });
            }
            if (!isCreator(club, req.userSession.userId) && targetUserId !== req.userSession.userId) {
                return res.status(403).json({ success: false, message: "Not allowed." });
            }

            db.prepare("DELETE FROM club_members WHERE club_id = ? AND user_id = ?").run(clubId, targetUserId);
            return res.json({ success: true, member_count: countApprovedMembers(clubId) });
        } catch (error) {
            console.error("Remove club member error:", error.message);
            return res.status(500).json({ success: false, message: "Could not remove member." });
        }
    });

    /* -------------------------------------------------
       CLUB SUB-GROUPS / CHAT CHANNELS (WHATSAPP-COMMUNITY STYLE)
    ------------------------------------------------- */
    app.get("/api/clubs/:id/channels", requireLogin, (req, res) => {
        try {
            const clubId = Number(req.params.id);
            const club = db.prepare("SELECT * FROM clubs WHERE id = ?").get(clubId);
            if (!club) return res.status(404).json({ success: false, message: "Club not found." });
            if (club.status !== "approved" || !isApprovedMember(club, req.userSession.userId)) {
                return res.status(403).json({ success: false, message: "Join this approved club to view its sub-group chats." });
            }

            const channels = db.prepare(`
                SELECT cc.*,
                    (SELECT COUNT(*) FROM club_channel_messages m WHERE m.channel_id = cc.id) AS message_count,
                    (SELECT m.content FROM club_channel_messages m WHERE m.channel_id = cc.id ORDER BY m.id DESC LIMIT 1) AS last_message
                FROM club_channels cc
                WHERE cc.club_id = ?
                ORDER BY CASE WHEN cc.posting_mode = 'creator_only' THEN 0 ELSE 1 END, cc.id ASC
            `).all(clubId).map(ch => ({ ...ch, created_at: normalizeTimestamp(ch.created_at) }));

            return res.json({ success: true, channels });
        } catch (error) {
            console.error("Get club channels error:", error.message);
            return res.status(500).json({ success: false, message: "Could not load sub-groups." });
        }
    });

    app.post("/api/clubs/:id/channels", requireLogin, (req, res) => {
        try {
            const clubId = Number(req.params.id);
            const club = db.prepare("SELECT * FROM clubs WHERE id = ?").get(clubId);
            if (!club) return res.status(404).json({ success: false, message: "Club not found." });
            if (club.status !== "approved") {
                return res.status(403).json({ success: false, message: "Club must be approved by an admin before creating sub-groups." });
            }
            if (!isCreator(club, req.userSession.userId)) {
                return res.status(403).json({ success: false, message: "Only the club creator can create sub-groups." });
            }

            const name = String(req.body.name || "").trim();
            const description = String(req.body.description || "").trim();
            const postingMode = req.body.posting_mode === "creator_only" ? "creator_only" : "all_members";
            if (!name || name.length > 60) {
                return res.status(400).json({ success: false, message: "Sub-group name must be 1–60 characters." });
            }

            const result = db.prepare(`
                INSERT INTO club_channels (club_id, name, description, posting_mode, created_by)
                VALUES (?, ?, ?, ?, ?)
            `).run(clubId, name, description, postingMode, req.userSession.userId);

            const channel = db.prepare("SELECT * FROM club_channels WHERE id = ?").get(result.lastInsertRowid);
            return res.status(201).json({
                success: true,
                channel: { ...channel, message_count: 0, last_message: null, created_at: normalizeTimestamp(channel.created_at) }
            });
        } catch (error) {
            console.error("Create club channel error:", error.message);
            return res.status(500).json({ success: false, message: "Could not create sub-group." });
        }
    });

    app.patch("/api/clubs/:id/channels/:channelId", requireLogin, (req, res) => {
        try {
            const clubId = Number(req.params.id);
            const channelId = Number(req.params.channelId);
            const club = db.prepare("SELECT * FROM clubs WHERE id = ?").get(clubId);
            if (!club) return res.status(404).json({ success: false, message: "Club not found." });
            if (!isCreator(club, req.userSession.userId)) {
                return res.status(403).json({ success: false, message: "Only the club creator can edit sub-groups." });
            }
            const ch = db.prepare("SELECT * FROM club_channels WHERE id = ? AND club_id = ?").get(channelId, clubId);
            if (!ch) return res.status(404).json({ success: false, message: "Sub-group not found." });

            const name = req.body.name !== undefined ? String(req.body.name).trim() : ch.name;
            const description = req.body.description !== undefined ? String(req.body.description).trim() : ch.description;
            const postingMode = req.body.posting_mode === "creator_only"
                ? "creator_only"
                : (req.body.posting_mode === "all_members" ? "all_members" : ch.posting_mode);
            if (!name || name.length > 60) {
                return res.status(400).json({ success: false, message: "Sub-group name must be 1–60 characters." });
            }

            db.prepare(
                "UPDATE club_channels SET name = ?, description = ?, posting_mode = ? WHERE id = ?"
            ).run(name, description, postingMode, channelId);

            return res.json({ success: true });
        } catch (error) {
            console.error("Update club channel error:", error.message);
            return res.status(500).json({ success: false, message: "Could not update sub-group." });
        }
    });

    app.delete("/api/clubs/:id/channels/:channelId", requireLogin, (req, res) => {
        try {
            const clubId = Number(req.params.id);
            const channelId = Number(req.params.channelId);
            const club = db.prepare("SELECT * FROM clubs WHERE id = ?").get(clubId);
            if (!club) return res.status(404).json({ success: false, message: "Club not found." });
            if (!isCreator(club, req.userSession.userId)) {
                return res.status(403).json({ success: false, message: "Only the club creator can delete sub-groups." });
            }
            db.prepare("DELETE FROM club_channels WHERE id = ? AND club_id = ?").run(channelId, clubId);
            return res.json({ success: true });
        } catch (error) {
            console.error("Delete club channel error:", error.message);
            return res.status(500).json({ success: false, message: "Could not delete sub-group." });
        }
    });

    app.get("/api/clubs/:id/channels/:channelId/messages", requireLogin, (req, res) => {
        try {
            const clubId = Number(req.params.id);
            const channelId = Number(req.params.channelId);
            const club = db.prepare("SELECT * FROM clubs WHERE id = ?").get(clubId);
            if (!club) return res.status(404).json({ success: false, message: "Club not found." });
            if (club.status !== "approved" || !isApprovedMember(club, req.userSession.userId)) {
                return res.status(403).json({ success: false, message: "Approved club membership is required." });
            }

            const channel = db.prepare("SELECT * FROM club_channels WHERE id = ? AND club_id = ?").get(channelId, clubId);
            if (!channel) return res.status(404).json({ success: false, message: "Sub-group not found." });

            const messages = db.prepare(`
                SELECT m.*, u.full_name AS sender_name, u.profile_picture AS sender_picture, u.department AS sender_department
                FROM club_channel_messages m
                INNER JOIN users u ON u.id = m.sender_id
                WHERE m.channel_id = ?
                ORDER BY m.id ASC
                LIMIT 200
            `).all(channelId).map(m => ({ ...m, created_at: normalizeTimestamp(m.created_at) }));

            return res.json({ success: true, channel, messages });
        } catch (error) {
            console.error("Load channel messages error:", error.message);
            return res.status(500).json({ success: false, message: "Could not load sub-group messages." });
        }
    });

    app.post("/api/clubs/:id/channels/:channelId/messages", requireLogin, (req, res) => {
        try {
            const clubId = Number(req.params.id);
            const channelId = Number(req.params.channelId);
            const userId = req.userSession.userId;
            const club = db.prepare("SELECT * FROM clubs WHERE id = ?").get(clubId);
            if (!club) return res.status(404).json({ success: false, message: "Club not found." });
            if (club.status !== "approved" || !isApprovedMember(club, userId)) {
                return res.status(403).json({ success: false, message: "Approved club membership is required." });
            }

            const channel = db.prepare("SELECT * FROM club_channels WHERE id = ? AND club_id = ?").get(channelId, clubId);
            if (!channel) return res.status(404).json({ success: false, message: "Sub-group not found." });

            if (channel.posting_mode === "creator_only" && !isCreator(club, userId)) {
                return res.status(403).json({ success: false, message: "Only the club creator can post in this announcement sub-group." });
            }

            const content = String(req.body.content || "").trim();
            if (!content || content.length > 2000) {
                return res.status(400).json({ success: false, message: "Message must be 1–2000 characters." });
            }

            const result = db.prepare(`
                INSERT INTO club_channel_messages (channel_id, sender_id, content)
                VALUES (?, ?, ?)
            `).run(channelId, userId, content);

            const message = db.prepare(`
                SELECT m.*, u.full_name AS sender_name, u.profile_picture AS sender_picture, u.department AS sender_department
                FROM club_channel_messages m
                INNER JOIN users u ON u.id = m.sender_id
                WHERE m.id = ?
            `).get(result.lastInsertRowid);

            return res.status(201).json({
                success: true,
                message: { ...message, created_at: normalizeTimestamp(message.created_at) }
            });
        } catch (error) {
            console.error("Send channel message error:", error.message);
            return res.status(500).json({ success: false, message: "Could not send message." });
        }
    });

    /* -------------------------------------------------
       CLUB SHOWCASE POSTS (INSTAGRAM-CHANNEL STYLE)
    ------------------------------------------------- */
    app.get("/api/clubs/:id/posts", requireLogin, (req, res) => {
        try {
            const clubId = Number(req.params.id);
            const viewerId = req.userSession.userId;
            const club = db.prepare("SELECT * FROM clubs WHERE id = ?").get(clubId);
            if (!club) return res.status(404).json({ success: false, message: "Club not found." });
            if (club.status !== "approved" && !isCreator(club, viewerId) && !req.userSession.isAdmin) {
                return res.status(403).json({ success: false, message: "Club not available yet." });
            }

            const memberAccess = isApprovedMember(club, viewerId);
            const rows = db.prepare(`
                SELECT cp.*,
                    u.full_name AS author_name,
                    u.department AS author_department,
                    u.profile_picture AS author_picture,
                    (SELECT COUNT(*) FROM club_post_likes l WHERE l.club_post_id = cp.id) AS like_count,
                    (SELECT COUNT(*) FROM club_post_comments c WHERE c.club_post_id = cp.id) AS comment_count,
                    EXISTS(SELECT 1 FROM club_post_likes myl WHERE myl.club_post_id = cp.id AND myl.user_id = ?) AS liked_by_me
                FROM club_posts cp
                INNER JOIN users u ON u.id = cp.author_id
                WHERE cp.club_id = ?
                ${memberAccess ? "" : "AND cp.visibility = 'public'"}
                ORDER BY cp.pinned DESC, cp.created_at DESC, cp.id DESC
            `).all(viewerId, clubId).map(p => ({
                ...p,
                pinned: Boolean(p.pinned),
                like_count: Number(p.like_count || 0),
                comment_count: Number(p.comment_count || 0),
                liked_by_me: Boolean(p.liked_by_me),
                created_at: normalizeTimestamp(p.created_at)
            }));

            return res.json({ success: true, posts: rows });
        } catch (error) {
            console.error("Club posts error:", error.message);
            return res.status(500).json({ success: false, message: "Could not load club showcase posts." });
        }
    });

    app.post(
        "/api/clubs/:id/posts",
        requireLogin,
        runSingleUpload(postUpload, "clubImage", "5 MiB"),
        (req, res) => {
            const cleanup = () => safeUnlink(req.file?.path);
            try {
                const clubId = Number(req.params.id);
                const userId = req.userSession.userId;
                const club = db.prepare("SELECT * FROM clubs WHERE id = ?").get(clubId);
                if (!club) {
                    cleanup();
                    return res.status(404).json({ success: false, message: "Club not found." });
                }
                if (club.status !== "approved") {
                    cleanup();
                    return res.status(403).json({ success: false, message: "Club must be approved before publishing posts." });
                }

                const creator = isCreator(club, userId);
                const member = isApprovedMember(club, userId);
                if (!creator && !(member && club.members_can_post)) {
                    cleanup();
                    return res.status(403).json({ success: false, message: "Only the club creator can publish showcase posts right now." });
                }

                const content = String(req.body.content || "").trim();
                const visibility = req.body.visibility === "members" ? "members" : "public";
                if (!content && !req.file) {
                    cleanup();
                    return res.status(400).json({ success: false, message: "Write a caption or attach a photo." });
                }
                if (content.length > 2000) {
                    cleanup();
                    return res.status(400).json({ success: false, message: "Caption cannot exceed 2000 characters." });
                }

                const imageUrl = req.file ? `/uploads/posts/${req.file.filename}` : null;
                persistUpload(req.file);
                const result = db.prepare(`
                    INSERT INTO club_posts (club_id, author_id, content, image_url, visibility, pinned)
                    VALUES (?, ?, ?, ?, ?, 0)
                `).run(clubId, userId, content, imageUrl, visibility);

                const post = db.prepare(`
                    SELECT cp.*, u.full_name AS author_name, u.department AS author_department, u.profile_picture AS author_picture
                    FROM club_posts cp
                    INNER JOIN users u ON u.id = cp.author_id
                    WHERE cp.id = ?
                `).get(result.lastInsertRowid);

                return res.status(201).json({
                    success: true,
                    post: {
                        ...post,
                        pinned: false,
                        like_count: 0,
                        comment_count: 0,
                        liked_by_me: false,
                        created_at: normalizeTimestamp(post.created_at)
                    }
                });
            } catch (error) {
                cleanup();
                console.error("Create club post error:", error.message);
                return res.status(500).json({ success: false, message: "Could not publish club post." });
            }
        }
    );

    app.patch("/api/clubs/:id/posts/:postId", requireLogin, (req, res) => {
        try {
            const clubId = Number(req.params.id);
            const postId = Number(req.params.postId);
            const club = db.prepare("SELECT * FROM clubs WHERE id = ?").get(clubId);
            if (!club) return res.status(404).json({ success: false, message: "Club not found." });
            const post = db.prepare("SELECT * FROM club_posts WHERE id = ? AND club_id = ?").get(postId, clubId);
            if (!post) return res.status(404).json({ success: false, message: "Post not found." });

            const creator = isCreator(club, req.userSession.userId);
            if (!creator && Number(post.author_id) !== Number(req.userSession.userId)) {
                return res.status(403).json({ success: false, message: "Not allowed." });
            }

            const pinned = req.body.pinned !== undefined && creator ? (req.body.pinned ? 1 : 0) : post.pinned;
            const content = req.body.content !== undefined ? String(req.body.content).trim() : post.content;
            const visibility = req.body.visibility === "members" || req.body.visibility === "public"
                ? req.body.visibility
                : post.visibility;

            db.prepare(
                "UPDATE club_posts SET content = ?, visibility = ?, pinned = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?"
            ).run(content, visibility, pinned, postId);

            return res.json({ success: true });
        } catch (error) {
            console.error("Update club post error:", error.message);
            return res.status(500).json({ success: false, message: "Could not update club post." });
        }
    });

    app.delete("/api/clubs/:id/posts/:postId", requireLogin, (req, res) => {
        try {
            const clubId = Number(req.params.id);
            const postId = Number(req.params.postId);
            const club = db.prepare("SELECT * FROM clubs WHERE id = ?").get(clubId);
            if (!club) return res.status(404).json({ success: false, message: "Club not found." });
            const post = db.prepare("SELECT * FROM club_posts WHERE id = ? AND club_id = ?").get(postId, clubId);
            if (!post) return res.status(404).json({ success: false, message: "Post not found." });

            if (!isCreator(club, req.userSession.userId) && Number(post.author_id) !== Number(req.userSession.userId) && !req.userSession.isAdmin) {
                return res.status(403).json({ success: false, message: "Not allowed." });
            }

            db.prepare("DELETE FROM club_posts WHERE id = ?").run(postId);
            if (post.image_url) safeUnlink(path.join(UPLOADS_DIR, "posts", path.basename(post.image_url)));
            return res.json({ success: true });
        } catch (error) {
            console.error("Delete club post error:", error.message);
            return res.status(500).json({ success: false, message: "Could not delete club post." });
        }
    });

    app.post("/api/clubs/:id/posts/:postId/like", requireLogin, (req, res) => {
        try {
            const clubId = Number(req.params.id);
            const postId = Number(req.params.postId);
            const userId = req.userSession.userId;
            const post = db.prepare("SELECT * FROM club_posts WHERE id = ? AND club_id = ?").get(postId, clubId);
            if (!post) return res.status(404).json({ success: false, message: "Post not found." });

            const existing = db.prepare(
                "SELECT id FROM club_post_likes WHERE club_post_id = ? AND user_id = ?"
            ).get(postId, userId);

            let liked;
            if (existing) {
                db.prepare("DELETE FROM club_post_likes WHERE id = ?").run(existing.id);
                liked = false;
            } else {
                db.prepare("INSERT INTO club_post_likes (club_post_id, user_id) VALUES (?, ?)").run(postId, userId);
                liked = true;
            }

            const likeCount = Number(
                db.prepare("SELECT COUNT(*) AS count FROM club_post_likes WHERE club_post_id = ?").get(postId).count || 0
            );
            return res.json({ success: true, liked, like_count: likeCount });
        } catch (error) {
            console.error("Club post like error:", error.message);
            return res.status(500).json({ success: false, message: "Could not update like." });
        }
    });

    app.get("/api/clubs/:id/posts/:postId/comments", requireLogin, (req, res) => {
        try {
            const clubId = Number(req.params.id);
            const postId = Number(req.params.postId);
            const post = db.prepare("SELECT * FROM club_posts WHERE id = ? AND club_id = ?").get(postId, clubId);
            if (!post) return res.status(404).json({ success: false, message: "Post not found." });

            const comments = db.prepare(`
                SELECT c.*, u.full_name, u.department, u.profile_picture
                FROM club_post_comments c
                INNER JOIN users u ON u.id = c.user_id
                WHERE c.club_post_id = ? AND u.account_status = 'approved'
                ORDER BY c.created_at ASC
            `).all(postId).map(c => ({ ...c, created_at: normalizeTimestamp(c.created_at) }));

            return res.json({ success: true, comments });
        } catch (error) {
            console.error("Club post comments error:", error.message);
            return res.status(500).json({ success: false, message: "Could not load comments." });
        }
    });

    app.post("/api/clubs/:id/posts/:postId/comments", requireLogin, (req, res) => {
        try {
            const clubId = Number(req.params.id);
            const postId = Number(req.params.postId);
            const userId = req.userSession.userId;
            const club = db.prepare("SELECT * FROM clubs WHERE id = ?").get(clubId);
            const post = db.prepare("SELECT * FROM club_posts WHERE id = ? AND club_id = ?").get(postId, clubId);
            if (!club || !post) return res.status(404).json({ success: false, message: "Post not found." });

            if (post.visibility === "members" && !isApprovedMember(club, userId)) {
                return res.status(403).json({ success: false, message: "Members-only post." });
            }

            const content = String(req.body.content || "").trim();
            if (!content || content.length > 1000) {
                return res.status(400).json({ success: false, message: "Comment must be 1–1000 characters." });
            }

            const result = db.prepare(
                "INSERT INTO club_post_comments (club_post_id, user_id, content) VALUES (?, ?, ?)"
            ).run(postId, userId, content);

            const comment = db.prepare(`
                SELECT c.*, u.full_name, u.department, u.profile_picture
                FROM club_post_comments c
                INNER JOIN users u ON u.id = c.user_id
                WHERE c.id = ?
            `).get(result.lastInsertRowid);

            return res.status(201).json({
                success: true,
                comment: { ...comment, created_at: normalizeTimestamp(comment.created_at) }
            });
        } catch (error) {
            console.error("Create club post comment error:", error.message);
            return res.status(500).json({ success: false, message: "Could not post comment." });
        }
    });
};
