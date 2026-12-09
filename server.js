require("dotenv").config();

const db = require("./database");

const express = require("express");
const nodemailer = require("nodemailer");
const crypto = require("crypto");
const bcrypt = require("bcryptjs");


const fs = require("fs");
const path = require("path");
const multer = require("multer");


/* =====================================================
   EMAIL CONFIGURATION
===================================================== */

/* =====================================================
   EXPRESS
===================================================== */

const app = express();
app.use("/uploads", express.static(path.join(__dirname, "uploads")));
const postColumns = db.prepare("PRAGMA table_info(posts)").all();

if (!postColumns.some(column => column.name === "image_url")) {
    db.exec("ALTER TABLE posts ADD COLUMN image_url TEXT");
}
const PORT = 3000;


/* =====================================================
   SESSION STORE
===================================================== */

const sessionStore = new Map();


/* =====================================================
   MIDDLEWARE
===================================================== */

app.use(express.json());

app.use(
    express.urlencoded({
        extended: true
    })
);



/* =====================================================
   PROFILE PICTURE UPLOAD
===================================================== */

const profileUploadDir = path.join(
    __dirname,
    "uploads",
    "profiles"
);

fs.mkdirSync(profileUploadDir, { recursive: true });

const profileStorage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, profileUploadDir);
    },

    filename: (req, file, cb) => {
        const extensions = {
            "image/jpeg": ".jpg",
            "image/png": ".png",
            "image/webp": ".webp"
        };

        const extension = extensions[file.mimetype];

        if (!extension) {
            return cb(new Error("Unsupported image type"));
        }

        cb(null, crypto.randomUUID() + extension);
    }
});

const profileUpload = multer({
    storage: profileStorage,
    limits: {
        fileSize: 2 * 1024 * 1024
    },
    fileFilter: (req, file, cb) => {
        const allowedTypes = [
            "image/jpeg",
            "image/png",
            "image/webp"
        ];

        if (!allowedTypes.includes(file.mimetype)) {
            return cb(
                new Error("Only JPG, PNG, and WebP images are allowed.")
            );
        }

        cb(null, true);
    }
});

const postUploadDir = path.join(
    __dirname,
    "uploads",
    "posts"
);

fs.mkdirSync(postUploadDir, { recursive: true });

const postStorage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, postUploadDir);
    },
    filename: (req, file, cb) => {
        const extensions = {
            "image/jpeg": ".jpg",
            "image/png": ".png",
            "image/webp": ".webp"
        };

        const extension = extensions[file.mimetype];

        if (!extension) {
            return cb(new Error("Unsupported image type."));
        }

        cb(null, crypto.randomUUID() + extension);
    }
});

const postUpload = multer({
    storage: postStorage,
    limits: { fileSize: 5 * 1024 * 1024 },
    fileFilter: (req, file, cb) => {
        const allowed = [
            "image/jpeg",
            "image/png",
            "image/webp"
        ];

        if (!allowed.includes(file.mimetype)) {
            return cb(new Error("Only JPG, PNG, and WebP images are allowed."));
        }

        cb(null, true);
    }
});


/* =====================================================
   SESSION HELPERS
===================================================== */

function getSession(req) {

    const cookieHeader =
        req.headers.cookie || "";


    const cookies =
        cookieHeader
            .split(";")
            .map(cookie => cookie.trim())
            .filter(Boolean);


    const sessionCookie =
        cookies.find(
            cookie =>
                cookie.startsWith(
                    "jis_session="
                )
        );


    if (!sessionCookie) {

        return null;

    }


    const token =
        sessionCookie.substring(
            "jis_session=".length
        );


    return (
        sessionStore.get(token) ||
        null
    );

}


/* =====================================================
   REQUIRE LOGIN
===================================================== */

function requireLogin(
    req,
    res,
    next
) {

    const session =
        getSession(req);


    if (!session) {

        return res.status(401).json({

            success: false,

            message:
                "Please log in to access the campus."

        });

    }


    req.userSession =
        session;


    next();

}


/* =====================================================
   REQUIRE ADMIN
===================================================== */

function requireAdmin(
    req,
    res,
    next
) {

    const session =
        getSession(req);


    if (!session) {

        return res.status(401).json({

            success: false,

            message:
                "Administrator login required."

        });

    }


    if (!session.isAdmin) {

        return res.status(403).json({

            success: false,

            message:
                "Administrator access required."

        });

    }


    req.adminSession =
        session;


    next();

}


/* =====================================================
   PROTECT ADMIN PAGE
===================================================== */

app.get(
    "/admin/admin.html",
    (req, res, next) => {

        const session =
            getSession(req);


        if (
            !session ||
            !session.isAdmin
        ) {

            return res.redirect(
                "/auth/login.html"
            );

        }


        next();

    },

    (req, res) => {

        res.sendFile(
            __dirname +
            "/admin/admin.html"
        );

    }
);


/* =====================================================
   STATIC FILES
===================================================== */

app.use(
    express.static(__dirname)
);


/* =====================================================
   EMAIL TRANSPORTER
===================================================== */

const transporter =
    nodemailer.createTransport({

        service: "gmail",

        auth: {

            user:
                process.env.EMAIL_USER,

            pass:
                process.env.EMAIL_PASS

        }

    });


/* =====================================================
   OTP STORAGE
===================================================== */

const otpStore =
    new Map();


/* =====================================================
   TEST ROUTE
===================================================== */

app.get(
    "/api/test",
    (req, res) => {

        res.json({

            success: true,

            message:
                "JIS Campus backend is working!"

        });

    }
);


/* =====================================================
   SEND OTP
===================================================== */

app.post(
    "/api/send-otp",
    async (req, res) => {

        const {
            email
        } = req.body;


        if (!email) {

            return res.status(400).json({

                success: false,

                message:
                    "Email is required."

            });

        }


        const otp =
            crypto
                .randomInt(
                    100000,
                    1000000
                )
                .toString();


        otpStore.set(
            email,
            {

                otp: otp,

                expiresAt:
                    Date.now() +
                    (
                        5 *
                        60 *
                        1000
                    )

            }
        );


        try {

            await transporter.sendMail({

                from:
                    `"JIS Campus" <${process.env.EMAIL_USER}>`,

                to:
                    email,

                subject:
                    "JIS Campus — Email Verification Code",

                text:
                    `Your JIS Campus verification code is ${otp}.\n\n` +
                    `This code expires in 5 minutes.\n\n` +
                    `If you did not request this code, please ignore this email.`

            });


            console.log("");
            console.log(
                "======================================"
            );
            console.log(
                `OTP SENT TO: ${email}`
            );
            console.log(
                "======================================"
            );
            console.log("");


            res.json({

                success: true,

                message:
                    "Verification code sent successfully."

            });


        } catch (error) {

            console.error("");
            console.error(
                "EMAIL ERROR:"
            );
            console.error(error);
            console.error("");


            otpStore.delete(
                email
            );


            res.status(500).json({

                success: false,

                message:
                    "Unable to send verification email."

            });

        }

    }
);


/* =====================================================
   REGISTER USER
===================================================== */

app.post(
    "/api/register",
    async (req, res) => {

        const {
            email,
            studentId,
            password
        } = req.body;


        /* ---------- VALIDATION ---------- */

        if (
            !email ||
            !studentId ||
            !password
        ) {

            return res.status(400).json({

                success: false,

                message:
                    "Email, Student ID and password are required."

            });

        }


        if (
            password.length < 8
        ) {

            return res.status(400).json({

                success: false,

                message:
                    "Password must contain at least 8 characters."

            });

        }


        /* ---------- EXISTING USER ---------- */

        const existingUser =
            db.prepare(`
                SELECT id
                FROM users
                WHERE email = ?
                OR student_id = ?
            `).get(
                email,
                studentId
            );


        if (existingUser) {

            return res.status(409).json({

                success: false,

                message:
                    "An account with this email or Student ID already exists."

            });

        }


        try {

            /* ---------- HASH PASSWORD ---------- */

            const passwordHash =
                await bcrypt.hash(
                    password,
                    12
                );


            /* ---------- CREATE USER ---------- */

            const result =
                db.prepare(`
                    INSERT INTO users (
                        email,
                        student_id,
                        password_hash,
                        email_verified,
                        account_status
                    )
                    VALUES (
                        ?,
                        ?,
                        ?,
                        0,
                        'pending'
                    )
                `).run(
                    email,
                    studentId,
                    passwordHash
                );


            console.log("");
            console.log(
                "======================================"
            );
            console.log(
                "NEW USER REGISTERED"
            );
            console.log(
                `USER ID: ${result.lastInsertRowid}`
            );
            console.log(
                `EMAIL: ${email}`
            );
            console.log(
                `STUDENT ID: ${studentId}`
            );
            console.log(
                "STATUS: pending"
            );
            console.log(
                "======================================"
            );
            console.log("");


            res.json({

                success: true,

                message:
                    "Account created successfully.",

                userId:
                    result.lastInsertRowid

            });


        } catch (error) {

            console.error("");
            console.error(
                "REGISTRATION ERROR:"
            );
            console.error(error);
            console.error("");


            res.status(500).json({

                success: false,

                message:
                    "Unable to create account."

            });

        }

    }
);


/* =====================================================
   VERIFY OTP
===================================================== */

app.post(
    "/api/verify-otp",
    (req, res) => {

        const {
            email,
            otp
        } = req.body;


        if (
            !email ||
            !otp
        ) {

            return res.status(400).json({

                success: false,

                message:
                    "Email and verification code are required."

            });

        }


        const storedData =
            otpStore.get(
                email
            );


        if (!storedData) {

            return res.status(400).json({

                success: false,

                message:
                    "Verification code not found or expired."

            });

        }


        if (
            Date.now() >
            storedData.expiresAt
        ) {

            otpStore.delete(
                email
            );


            return res.status(400).json({

                success: false,

                message:
                    "Verification code has expired. Please request a new code."

            });

        }


        if (
            storedData.otp !==
            otp
        ) {

            return res.status(400).json({

                success: false,

                message:
                    "Incorrect verification code."

            });

        }


        /* ---------- OTP CORRECT ---------- */

        otpStore.delete(
            email
        );


        db.prepare(`
            UPDATE users
            SET email_verified = 1
            WHERE email = ?
        `).run(
            email
        );


        console.log("");
        console.log(
            "======================================"
        );
        console.log(
            "EMAIL VERIFIED"
        );
        console.log(
            `EMAIL: ${email}`
        );
        console.log(
            "======================================"
        );
        console.log("");


        res.json({

            success: true,

            message:
                "Email verified successfully."

        });

    }
);


/* =====================================================
   LOGIN API
===================================================== */

app.post(
    "/api/login",
    async (req, res) => {

        try {

            const {
                email,
                password
            } = req.body;


            /* ---------- VALIDATION ---------- */

            if (
                !email ||
                !password
            ) {

                return res.status(400).json({

                    success: false,

                    message:
                        "Please enter your email and password."

                });

            }


            /* ---------- FIND USER ---------- */

            const user =
                db.prepare(`
                    SELECT *
                    FROM users
                    WHERE email = ?
                `).get(
                    email
                );


            if (!user) {

                return res.status(401).json({

                    success: false,

                    message:
                        "Invalid email or password."

                });

            }


            /* ---------- PASSWORD ---------- */

            const passwordMatch =
                await bcrypt.compare(
                    password,
                    user.password_hash
                );


            if (!passwordMatch) {

                return res.status(401).json({

                    success: false,

                    message:
                        "Invalid email or password."

                });

            }


            /* ---------- EMAIL ---------- */

            if (
                !user.email_verified
            ) {

                return res.status(403).json({

                    success: false,

                    message:
                        "Please verify your email before logging in."

                });

            }


            /* ---------- ACCOUNT STATUS ---------- */

            if (
                user.account_status ===
                "pending"
            ) {

                return res.status(403).json({

                    success: false,

                    message:
                        "Your account is still waiting for administrator approval."

                });

            }


            if (
                user.account_status ===
                "rejected"
            ) {

                return res.status(403).json({

                    success: false,

                    message:
                        "Your account registration was rejected by the administrator."

                });

            }


            /* =================================================
               CREATE SESSION
            ================================================= */

            const sessionToken =
                crypto.randomBytes(
                    32
                ).toString("hex");


            sessionStore.set(
                sessionToken,
                {

                    userId:
                        user.id,

                    isAdmin:
                        user.is_admin === 1

                }
            );


            res.setHeader(
                "Set-Cookie",
                `jis_session=${sessionToken}; HttpOnly; Path=/; SameSite=Lax`
            );


            /* ---------- LOGIN SUCCESS ---------- */

            console.log("");
            console.log(
                "======================================"
            );
            console.log(
                "USER LOGIN"
            );
            console.log(
                `EMAIL: ${user.email}`
            );
            console.log(
                `USER ID: ${user.id}`
            );
            console.log(
                `ADMIN: ${
                    user.is_admin
                        ? "YES"
                        : "NO"
                }`
            );
            console.log(
                "======================================"
            );
            console.log("");


            res.json({

                success: true,

                message:
                    "Login successful.",

                user: {

                    id:
                        user.id,

                    email:
                        user.email,

                    studentId:
                        user.student_id,

                    fullName:
                        user.full_name,

                    department:
                        user.department,

                    course:
                        user.course,

                    semester:
                        user.semester,

                    section:
                        user.section,

                    bio:
                        user.bio,

                    isAdmin:
                        user.is_admin || 0

                }

            });


        } catch (error) {

            console.error("");
            console.error(
                "LOGIN ERROR:"
            );
            console.error(error);
            console.error("");


            res.status(500).json({

                success: false,

                message:
                    "Login failed. Please try again."

            });

        }

    }
);


/* =====================================================
   POSTS API
===================================================== */


/* =====================================================
   GET ALL POSTS
===================================================== */

app.get(
    "/api/posts",
    requireLogin,
    (req, res) => {

        try {

            const posts =
                db.prepare(`
                    SELECT
                        posts.id,
                        posts.user_id,
                        posts.content,
                        posts.image_url,
                        posts.created_at,
                        posts.updated_at,

                        users.full_name,
                        users.department,
                        users.course,
                        users.semester,
                        users.section,
                        users.profile_picture

                    FROM posts

                    INNER JOIN users
                        ON posts.user_id =
                           users.id

                    WHERE users.account_status =
                        'approved'

                    ORDER BY
                        posts.created_at DESC
                `).all();


            res.json({

                success: true,

                posts

            });


        } catch (error) {

            console.error(
                "Get posts error:",
                error
            );


            res.status(500).json({

                success: false,

                message:
                    "Failed to load campus posts."

            });

        }

    }
);


/* =====================================================
   CREATE POST
===================================================== */
app.post(
    "/api/posts",
    requireLogin,
    postUpload.single("postImage"),
    (req, res) => {
        try {
            const content = req.body.content?.trim() || "";
            const imageUrl = req.file
                ? `/uploads/posts/${req.file.filename}`
                : null;

            if (!content && !imageUrl) {
                return res.status(400).json({
                    success: false,
                    message: "Please add text or an image."
                });
            }

            if (content.length > 1000) {
                return res.status(400).json({
                    success: false,
                    message: "Post cannot exceed 1000 characters."
                });
            }

            const user = db.prepare(`
                SELECT id, full_name, department, course, semester,
                       section, account_status
                FROM users
                WHERE id = ?
            `).get(req.userSession.userId);

            if (!user) {
                return res.status(404).json({
                    success: false,
                    message: "User not found."
                });
            }

            if (user.account_status !== "approved") {
                return res.status(403).json({
                    success: false,
                    message: "Your account is not approved."
                });
            }

            const result = db.prepare(`
                INSERT INTO posts (user_id, content, image_url)
                VALUES (?, ?, ?)
            `).run(user.id, content, imageUrl);

            const post = db.prepare(`
                SELECT
                    posts.id,
                    posts.user_id,
                    posts.content,
                    posts.image_url,
                    posts.created_at,
                    posts.updated_at,
                    users.full_name,
                    users.department,
                    users.course,
                    users.semester,
                    users.section,
                    users.profile_picture
                FROM posts
                INNER JOIN users ON posts.user_id = users.id
                WHERE posts.id = ?
            `).get(result.lastInsertRowid);

            console.log(`New post created by user ${user.id}`);

            res.status(201).json({
                success: true,
                message: "Post created successfully.",
                post
            });
        } catch (error) {
            console.error("Create post error:", error);
            res.status(500).json({
                success: false,
                message: "Unable to create post."
            });
        }
    }
);

/* =====================================================
   DELETE POST
===================================================== */

app.delete(
    "/api/posts/:id",
    requireLogin,
    (req, res) => {

        try {

            const postId =
                Number(
                    req.params.id
                );


            if (
                !postId ||
                !Number.isInteger(
                    postId
                )
            ) {

                return res.status(400).json({

                    success: false,

                    message:
                        "Invalid post ID."

                });

            }


            /* ---------- FIND POST ---------- */

            const post =
                db.prepare(`
                    SELECT
                        id,
                        user_id
                    FROM posts
                    WHERE id = ?
                `).get(
                    postId
                );


            if (!post) {

                return res.status(404).json({

                    success: false,

                    message:
                        "Post not found."

                });

            }


            /* ---------- OWNERSHIP ---------- */

            if (
                post.user_id !==
                req.userSession.userId
            ) {

                return res.status(403).json({

                    success: false,

                    message:
                        "You can only delete your own posts."

                });

            }


            /* ---------- DELETE ---------- */

            db.prepare(`
                DELETE FROM posts
                WHERE id = ?
            `).run(
                postId
            );


            console.log(
                `Post ${postId} deleted by user ${req.userSession.userId}`
            );


            res.json({

                success: true,

                message:
                    "Post deleted successfully."

            });


        } catch (error) {

            console.error(
                "Delete post error:",
                error
            );


            res.status(500).json({

                success: false,

                message:
                    "Failed to delete post."

            });

        }

    }
);

/* =====================================================
   POST LIKES API
===================================================== */

// LIKE OR UNLIKE A POST
app.post("/api/posts/:id/like", requireLogin, (req, res) => {
    try {
        const postId = Number(req.params.id);
        const userId = req.userSession.userId;

        if (!Number.isInteger(postId) || postId <= 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid post ID."
            });
        }

        const user = db.prepare(`
            SELECT account_status
            FROM users
            WHERE id = ?
        `).get(userId);

        if (!user || user.account_status !== "approved") {
            return res.status(403).json({
                success: false,
                message: "Only approved students can like posts."
            });
        }
const post = db.prepare(`
    SELECT
        id,
        user_id
    FROM posts
    WHERE id = ?
`).get(postId);
        if (!post) {
            return res.status(404).json({
                success: false,
                message: "Post not found."
            });
        }

        const existingLike = db.prepare(`
            SELECT id
            FROM post_likes
            WHERE post_id = ? AND user_id = ?
        `).get(postId, userId);

        let liked;

        if (existingLike) {
            db.prepare(`
                DELETE FROM post_likes
                WHERE post_id = ? AND user_id = ?
            `).run(postId, userId);

            liked = false;
        } else {
            db.prepare(`
                INSERT INTO post_likes (post_id, user_id)
                VALUES (?, ?)
            `).run(postId, userId);

            liked = true;
        }

// CREATE LIKE NOTIFICATION
if (
    liked &&
    String(post.user_id) !== String(userId)
) {

    const actor = db.prepare(`
        SELECT full_name
        FROM users
        WHERE id = ?
    `).get(userId);

    db.prepare(`
        INSERT INTO notifications
        (
            user_id,
            actor_id,
            type,
            message,
            post_id
        )
        VALUES (?, ?, ?, ?, ?)
    `).run(
        post.user_id,
        userId,
        "like",
        `${actor?.full_name || "Someone"} liked your post.`,
        postId
    );
}


        const count = db.prepare(`
            SELECT COUNT(*) AS count
            FROM post_likes
            WHERE post_id = ?
        `).get(postId).count;

        res.json({
            success: true,
            liked,
            count
        });
    } catch (error) {
        console.error("Like post error:", error);
        res.status(500).json({
            success: false,
            message: "Unable to update like."
        });
    }
});


// GET LIKES FOR A POST
app.get("/api/posts/:id/likes", requireLogin, (req, res) => {
    try {
        const postId = Number(req.params.id);

        if (!Number.isInteger(postId) || postId <= 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid post ID."
            });
        }

        const likes = db.prepare(`
            SELECT
                users.id AS user_id,
                users.full_name,
                users.department
            FROM post_likes
            JOIN users ON users.id = post_likes.user_id
            WHERE post_likes.post_id = ?
              AND users.account_status = 'approved'
            ORDER BY post_likes.created_at DESC
        `).all(postId);

        res.json({
            success: true,
            likes
        });
    } catch (error) {
        console.error("Get likes error:", error);
        res.status(500).json({
            success: false,
            message: "Unable to load likes."
        });
    }
});


/* =====================================================
   POST COMMENTS API
===================================================== */

// GET COMMENTS FOR A POST
app.get("/api/posts/:id/comments", requireLogin, (req, res) => {
    try {
        const postId = Number(req.params.id);

        if (!Number.isInteger(postId) || postId <= 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid post ID."
            });
        }

        const comments = db.prepare(`
            SELECT
                post_comments.id,
                post_comments.post_id,
                post_comments.user_id,
                post_comments.content,
                post_comments.created_at,
                users.full_name,
                users.department,
                users.profile_picture
            FROM post_comments
            JOIN users ON users.id = post_comments.user_id
            WHERE post_comments.post_id = ?
              AND users.account_status = 'approved'
            ORDER BY post_comments.created_at ASC
        `).all(postId);

        res.json({
            success: true,
            comments
        });
    } catch (error) {
        console.error("Get comments error:", error);
        res.status(500).json({
            success: false,
            message: "Unable to load comments."
        });
    }
});


// ADD A COMMENT
app.post("/api/posts/:id/comments", requireLogin, (req, res) => {
    try {
        const postId = Number(req.params.id);
        const userId = req.userSession.userId;
        const content = req.body.content?.trim();

        if (!Number.isInteger(postId) || postId <= 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid post ID."
            });
        }

        if (!content) {
            return res.status(400).json({
                success: false,
                message: "Comment cannot be empty."
            });
        }

        if (content.length > 1000) {
            return res.status(400).json({
                success: false,
                message: "Comment cannot exceed 1000 characters."
            });
        }

        const user = db.prepare(`
            SELECT account_status
            FROM users
            WHERE id = ?
        `).get(userId);

        if (!user || user.account_status !== "approved") {
            return res.status(403).json({
                success: false,
                message: "Only approved students can comment."
            });
        }

        const post = db.prepare(`
    SELECT
        id,
        user_id
    FROM posts
    WHERE id = ?
`).get(postId);

        if (!post) {
            return res.status(404).json({
                success: false,
                message: "Post not found."
            });
        }

        const result = db.prepare(`
            INSERT INTO post_comments (post_id, user_id, content)
            VALUES (?, ?, ?)
        `).run(postId, userId, content);

        // CREATE COMMENT NOTIFICATION
if (
    String(post.user_id) !== String(userId)
) {

    const actor = db.prepare(`
        SELECT full_name
        FROM users
        WHERE id = ?
    `).get(userId);

    db.prepare(`
        INSERT INTO notifications
        (
            user_id,
            actor_id,
            type,
            message,
            post_id
        )
        VALUES (?, ?, ?, ?, ?)
    `).run(
        post.user_id,
        userId,
        "comment",
        `${actor?.full_name || "Someone"} commented on your post.`,
        postId
    );
}

        const comment = db.prepare(`
            SELECT
                post_comments.id,
                post_comments.post_id,
                post_comments.user_id,
                post_comments.content,
                post_comments.created_at,
                users.full_name,
                users.department,
users.profile_picture
            FROM post_comments
            JOIN users ON users.id = post_comments.user_id
            WHERE post_comments.id = ?
        `).get(result.lastInsertRowid);

        const count = db.prepare(`
            SELECT COUNT(*) AS count
            FROM post_comments
            WHERE post_id = ?
        `).get(postId).count;

        res.status(201).json({
            success: true,
            comment,
            count
        });
    } catch (error) {
        console.error("Add comment error:", error);
        res.status(500).json({
            success: false,
            message: "Unable to add comment."
        });
    }
});


// DELETE YOUR OWN COMMENT
app.delete("/api/comments/:id", requireLogin, (req, res) => {
    try {
        const commentId = Number(req.params.id);
        const userId = req.userSession.userId;

        if (!Number.isInteger(commentId) || commentId <= 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid comment ID."
            });
        }

        const comment = db.prepare(`
            SELECT id, user_id
            FROM post_comments
            WHERE id = ?
        `).get(commentId);

        if (!comment) {
            return res.status(404).json({
                success: false,
                message: "Comment not found."
            });
        }

        if (
            comment.user_id !== userId &&
            !req.userSession.isAdmin
        ) {
            return res.status(403).json({
                success: false,
                message: "You cannot delete this comment."
            });
        }

        db.prepare(`
            DELETE FROM post_comments
            WHERE id = ?
        `).run(commentId);

        res.json({
            success: true,
            message: "Comment deleted."
        });
    } catch (error) {
        console.error("Delete comment error:", error);
        res.status(500).json({
            success: false,
            message: "Unable to delete comment."
        });
    }
});


/* =====================================================
   ADMIN API
===================================================== */


/* =====================================================
   GET ALL STUDENTS
===================================================== */

app.get(
    "/api/admin/users",
    requireAdmin,
    (req, res) => {

        try {

            const users =
                db.prepare(`
                    SELECT
                        id,
                        email,
                        student_id,
                        email_verified,
                        account_status,
                        full_name,
                        department,
                        course,
                        semester,
                        section,
                        bio,
                        created_at
                    FROM users
                    ORDER BY created_at DESC
                `).all();


            const pendingUsers =
                users.filter(
                    user =>
                        user.account_status ===
                        "pending"
                );


            const approvedUsers =
                users.filter(
                    user =>
                        user.account_status ===
                        "approved"
                );


            res.json({

                success: true,

                stats: {

                    total:
                        users.length,

                    pending:
                        pendingUsers.length,

                    approved:
                        approvedUsers.length

                },

                pendingUsers,

                users

            });


        } catch (error) {

            console.error(
                "Admin users error:",
                error
            );


            res.status(500).json({

                success: false,

                message:
                    "Failed to load students."

            });

        }

    }
);


/* =====================================================
   APPROVE / REJECT STUDENT
===================================================== */

app.patch(
    "/api/admin/users/status",
    requireAdmin,
    (req, res) => {

        try {

            const {
                userId,
                status
            } = req.body;


            if (
                !userId ||
                ![
                    "approved",
                    "rejected"
                ].includes(status)
            ) {

                return res.status(400).json({

                    success: false,

                    message:
                        "Invalid user ID or status."

                });

            }


            const result =
                db.prepare(`
                    UPDATE users
                    SET account_status = ?
                    WHERE id = ?
                `).run(
                    status,
                    userId
                );


            if (
                result.changes === 0
            ) {

                return res.status(404).json({

                    success: false,

                    message:
                        "Student not found."

                });

            }


            res.json({

                success: true,

                message:
                    `Student ${status} successfully.`

            });


        } catch (error) {

            console.error(
                "Status update error:",
                error
            );


            res.status(500).json({

                success: false,

                message:
                    "Failed to update student status."

            });

        }

    }
);

/* =====================================================
   PROFILE SETUP API
===================================================== */

app.patch("/api/profile-setup", requireLogin, (req, res) => {
    try {
        const {
            fullName,
            department,
            course,
            semester,
            section,
            bio
        } = req.body;

        if (
            !fullName?.trim() ||
            !department?.trim() ||
            !course?.trim() ||
            !semester?.trim() ||
            !section?.trim()
        ) {
            return res.status(400).json({
                success: false,
                message: "Please fill in all required fields."
            });
        }

        const userId = req.userSession.userId;

        const result = db.prepare(`
            UPDATE users
            SET
                full_name = ?,
                department = ?,
                course = ?,
                semester = ?,
                section = ?,
                bio = ?
            WHERE id = ?
        `).run(
            fullName.trim(),
            department.trim(),
            course.trim(),
            semester.trim(),
            section.trim(),
            (bio || "").trim(),
            userId
        );

        if (result.changes === 0) {
            return res.status(404).json({
                success: false,
                message: "User not found."
            });
        }

        res.json({
            success: true,
            message: "Profile saved successfully."
        });

    } catch (error) {
        console.error("Profile setup error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to save profile."
        });
    }
});

/* =====================================================
   ADMIN ACCOUNT CONFIGURATION
===================================================== */

const ADMIN_EMAIL =
    "ad7882781@gmail.com";


try {

    const result =
        db.prepare(`
            UPDATE users
            SET is_admin = 1
            WHERE email = ?
        `).run(
            ADMIN_EMAIL
        );


    if (
        result.changes > 0
    ) {

        console.log(
            `Admin account configured: ${ADMIN_EMAIL}`
        );

    } else {

        console.log(
            `Admin account not found: ${ADMIN_EMAIL}`
        );

    }


} catch (error) {

    console.error(
        "Admin setup error:",
        error
    );

}


/* =====================================================
   UPLOAD PROFILE PICTURE API
===================================================== */

app.post(
    "/api/profile-picture",
    requireLogin,
    profileUpload.single("profilePicture"),
    (req, res) => {
        try {
            if (!req.file) {
                return res.status(400).json({
                    success: false,
                    message: "Please select a picture."
                });
            }

            const pictureUrl =
                `/uploads/profiles/${req.file.filename}`;

            db.prepare(`
                UPDATE users
                SET profile_picture = ?
                WHERE id = ?
            `).run(
                pictureUrl,
                req.userSession.userId
            );

            res.json({
                success: true,
                message: "Profile picture uploaded successfully!",
                profilePicture: pictureUrl
            });

        } catch (error) {
            console.error("Profile picture error:", error);

            res.status(500).json({
                success: false,
                message: "Could not save profile picture."
            });
        }
    }
);

  
// GET CURRENT USER PROFILE
app.get("/api/me", requireLogin, (req, res) => {
    try {
        const user = db.prepare(`
            SELECT
                id,
                email,
                student_id,
                full_name,
                department,
                course,
                semester,
                section,
                bio,
                profile_picture,
                is_admin
            FROM users
            WHERE id = ?
        `).get(req.userSession.userId);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User account not found."
            });
        }

        res.json({
            success: true,
            user: {
                id: user.id,
                email: user.email,
                studentId: user.student_id,
                fullName: user.full_name,
                department: user.department,
                course: user.course,
                semester: user.semester,
                section: user.section,
                bio: user.bio,
                profilePicture: user.profile_picture,
                isAdmin: user.is_admin === 1
            }
        });
    } catch (error) {
        console.error("Get current profile error:", error);
        res.status(500).json({
            success: false,
            message: "Failed to load your profile."
        });
    }
});

// =====================================================
// PUBLIC USER PROFILE
// =====================================================

app.get("/api/users/:userId/profile", requireLogin, (req, res) => {

    try {

        const requestedUserId = Number(req.params.userId);

        if (!Number.isInteger(requestedUserId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid user ID."
            });
        }

        const user = db.prepare(`
            SELECT
                id,
                full_name,
                department,
                course,
                semester,
                section,
                bio,
                profile_picture
            FROM users
            WHERE id = ?
        `).get(requestedUserId);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found."
            });
        }

        res.json({
            success: true,
            user
        });

    } catch (error) {

        console.error("Public profile error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to load profile."
        });
    }
});

// =====================================================
// JIS CAMPUS — EVENTS, CLUBS, LOST & FOUND, NOTIFICATIONS
// Paste before app.listen(...)
// =====================================================

// -------------------- EVENTS --------------------

// Get all events
app.get("/api/events", requireLogin, (req, res) => {
    try {
        const events = db.prepare(`
            SELECT e.*, u.full_name AS creator_name
            FROM events e
            LEFT JOIN users u ON u.id = e.created_by
            ORDER BY e.event_date ASC, e.id DESC
        `).all();

        res.json({ success: true, events });
    } catch (error) {
        console.error("Events error:", error);
        res.status(500).json({ success: false, message: "Could not load events." });
    }
});

// Create event
app.post("/api/events", requireLogin, (req, res) => {
    try {
        const { title, description, event_date, event_time, location } = req.body;

        if (!title?.trim() || !description?.trim() || !event_date) {
            return res.status(400).json({
                success: false,
                message: "Title, description, and date are required."
            });
        }

        const result = db.prepare(`
            INSERT INTO events
            (title, description, event_date, event_time, location, created_by)
            VALUES (?, ?, ?, ?, ?, ?)
        `).run(
            title.trim(),
            description.trim(),
            event_date,
            event_time?.trim() || "",
            location?.trim() || "",
            req.userSession.userId
        );

        res.json({ success: true, eventId: result.lastInsertRowid });
    } catch (error) {
        console.error("Create event error:", error);
        res.status(500).json({ success: false, message: "Could not create event." });
    }
});

// Delete event (creator or admin)
app.delete("/api/events/:id", requireLogin, (req, res) => {
    try {
        const event = db.prepare("SELECT * FROM events WHERE id = ?")
            .get(req.params.id);

        if (!event) {
            return res.status(404).json({ success: false, message: "Event not found." });
        }

        if (
            String(event.created_by) !== String(req.userSession.userId) &&
            !req.userSession.isAdmin
        ) {
            return res.status(403).json({ success: false, message: "Not allowed." });
        }

        db.prepare("DELETE FROM events WHERE id = ?").run(req.params.id);
        res.json({ success: true });
    } catch (error) {
        console.error("Delete event error:", error);
        res.status(500).json({ success: false, message: "Could not delete event." });
    }
});


// -------------------- CLUBS --------------------

// Get clubs and member counts
app.get("/api/clubs", requireLogin, (req, res) => {
    try {
        const clubs = db.prepare(`
            SELECT c.*, u.full_name AS creator_name,
                COUNT(cm.id) AS member_count,
                EXISTS(
                    SELECT 1 FROM club_members mine
                    WHERE mine.club_id = c.id AND mine.user_id = ?
                ) AS joined
            FROM clubs c
            LEFT JOIN users u ON u.id = c.created_by
            LEFT JOIN club_members cm ON cm.club_id = c.id
            GROUP BY c.id
            ORDER BY c.created_at DESC
        `).all(req.userSession.userId);

        res.json({ success: true, clubs });
    } catch (error) {
        console.error("Clubs error:", error);
        res.status(500).json({ success: false, message: "Could not load clubs." });
    }
});

// Create club
app.post("/api/clubs", requireLogin, (req, res) => {
    try {
        const { name, description } = req.body;

        if (!name?.trim()) {
            return res.status(400).json({
                success: false,
                message: "Club name is required."
            });
        }

        const result = db.prepare(`
            INSERT INTO clubs (name, description, created_by)
            VALUES (?, ?, ?)
        `).run(
            name.trim(),
            description?.trim() || "",
            req.userSession.userId
        );

        res.json({ success: true, clubId: result.lastInsertRowid });
    } catch (error) {
        console.error("Create club error:", error);
        res.status(500).json({ success: false, message: "Could not create club." });
    }
});

// Join or leave a club
app.post("/api/clubs/:id/join", requireLogin, (req, res) => {
    try {
        const clubId = Number(req.params.id);
        const userId = req.userSession.userId;

        const club = db.prepare("SELECT id FROM clubs WHERE id = ?")
            .get(clubId);

        if (!club) {
            return res.status(404).json({ success: false, message: "Club not found." });
        }

        const existing = db.prepare(`
            SELECT id FROM club_members WHERE club_id = ? AND user_id = ?
        `).get(clubId, userId);

        if (existing) {
            db.prepare("DELETE FROM club_members WHERE club_id = ? AND user_id = ?")
                .run(clubId, userId);

            return res.json({ success: true, joined: false });
        }

        db.prepare(`
            INSERT INTO club_members (club_id, user_id)
            VALUES (?, ?)
        `).run(clubId, userId);

        res.json({ success: true, joined: true });
    } catch (error) {
        console.error("Join club error:", error);
        res.status(500).json({ success: false, message: "Could not update membership." });
    }
});

// Delete club (creator or admin)
app.delete("/api/clubs/:id", requireLogin, (req, res) => {
    try {
        const club = db.prepare("SELECT * FROM clubs WHERE id = ?")
            .get(req.params.id);

        if (!club) {
            return res.status(404).json({ success: false, message: "Club not found." });
        }

        if (
            String(club.created_by) !== String(req.userSession.userId) &&
            !req.userSession.isAdmin
        ) {
            return res.status(403).json({ success: false, message: "Not allowed." });
        }

        db.prepare("DELETE FROM clubs WHERE id = ?").run(req.params.id);
        res.json({ success: true });
    } catch (error) {
        console.error("Delete club error:", error);
        res.status(500).json({ success: false, message: "Could not delete club." });
    }
});


// -------------------- LOST & FOUND --------------------

// Get lost and found items
app.get("/api/lost-found", requireLogin, (req, res) => {
    try {
        const items = db.prepare(`
            SELECT lf.*, u.full_name AS creator_name
            FROM lost_found lf
            LEFT JOIN users u ON u.id = lf.created_by
            ORDER BY lf.created_at DESC
        `).all();

        res.json({ success: true, items });
    } catch (error) {
        console.error("Lost & Found error:", error);
        res.status(500).json({ success: false, message: "Could not load items." });
    }
});

// Report a lost or found item
app.post("/api/lost-found", requireLogin, (req, res) => {
    try {
        const { title, description, item_type, location, contact } = req.body;

        if (!title?.trim() || !description?.trim() ||
            !["lost", "found"].includes(item_type)) {
            return res.status(400).json({
                success: false,
                message: "Enter a title, description, and valid item type."
            });
        }

        const result = db.prepare(`
            INSERT INTO lost_found
            (title, description, item_type, location, contact, created_by)
            VALUES (?, ?, ?, ?, ?, ?)
        `).run(
            title.trim(),
            description.trim(),
            item_type,
            location?.trim() || "",
            contact?.trim() || "",
            req.userSession.userId
        );

        res.json({ success: true, itemId: result.lastInsertRowid });
    } catch (error) {
        console.error("Report item error:", error);
        res.status(500).json({ success: false, message: "Could not report item." });
    }
});

// Mark an item as resolved
app.patch("/api/lost-found/:id/resolve", requireLogin, (req, res) => {
    try {
        const item = db.prepare("SELECT * FROM lost_found WHERE id = ?")
            .get(req.params.id);

        if (!item) {
            return res.status(404).json({ success: false, message: "Item not found." });
        }

        if (
            String(item.created_by) !== String(req.userSession.userId) &&
            !req.userSession.isAdmin
        ) {
            return res.status(403).json({ success: false, message: "Not allowed." });
        }

        db.prepare("UPDATE lost_found SET status = 'resolved' WHERE id = ?")
            .run(req.params.id);

        res.json({ success: true });
    } catch (error) {
        console.error("Resolve item error:", error);
        res.status(500).json({ success: false, message: "Could not update item." });
    }
});

// Delete a lost/found item (creator or admin)
app.delete("/api/lost-found/:id", requireLogin, (req, res) => {
    try {
        const item = db.prepare("SELECT * FROM lost_found WHERE id = ?")
            .get(req.params.id);

        if (!item) {
            return res.status(404).json({ success: false, message: "Item not found." });
        }

        if (
            String(item.created_by) !== String(req.userSession.userId) &&
            !req.userSession.isAdmin
        ) {
            return res.status(403).json({ success: false, message: "Not allowed." });
        }

        db.prepare("DELETE FROM lost_found WHERE id = ?").run(req.params.id);
        res.json({ success: true });
    } catch (error) {
        console.error("Delete item error:", error);
        res.status(500).json({ success: false, message: "Could not delete item." });
    }
});


// -------------------- NOTIFICATIONS --------------------

// Get current user's notifications
app.get("/api/notifications", requireLogin, (req, res) => {
    try {
       const notifications = db.prepare(`
    SELECT
        n.*,
        u.full_name AS actor_name,
        u.profile_picture AS actor_profile_picture
    FROM notifications n
    LEFT JOIN users u ON u.id = n.actor_id
    WHERE n.user_id = ?
    ORDER BY n.created_at DESC
    LIMIT 100
`).all(req.userSession.userId);

        res.json({ success: true, notifications });
    } catch (error) {
        console.error("Notifications error:", error);
        res.status(500).json({
            success: false,
            message: "Could not load notifications."
        });
    }
});

// Mark one notification as read
app.patch("/api/notifications/:id/read", requireLogin, (req, res) => {
    try {
        const result = db.prepare(`
            UPDATE notifications SET is_read = 1
            WHERE id = ? AND user_id = ?
        `).run(req.params.id, req.userSession.userId);

        res.json({ success: true, updated: result.changes > 0 });
    } catch (error) {
        console.error("Read notification error:", error);
        res.status(500).json({ success: false, message: "Could not update notification." });
    }
});

// Mark all notifications as read
app.patch("/api/notifications/read-all", requireLogin, (req, res) => {
    try {
        db.prepare(`
            UPDATE notifications SET is_read = 1 WHERE user_id = ?
        `).run(req.userSession.userId);

        res.json({ success: true });
    } catch (error) {
        console.error("Read all notifications error:", error);
        res.status(500).json({ success: false, message: "Could not update notifications." });
    }
});

// Delete a notification
app.delete("/api/notifications/:id", requireLogin, (req, res) => {
    try {
        db.prepare(`
            DELETE FROM notifications WHERE id = ? AND user_id = ?
        `).run(req.params.id, req.userSession.userId);

        res.json({ success: true });
    } catch (error) {
        console.error("Delete notification error:", error);
        res.status(500).json({ success: false, message: "Could not delete notification." });
    }
});


/* =====================================================
   START SERVER
===================================================== */

 const server =
    app.listen(
        PORT,
        () => {

            console.log("");
            console.log(
                "======================================"
            );
            console.log(
                "       JIS CAMPUS SERVER RUNNING"
            );
            console.log(
                "======================================"
            );
            console.log("");
            console.log(
                `Local server: http://localhost:${PORT}`
            );
            console.log("");
            console.log(
                "Server is ready. Keep this terminal open."
            );
            console.log("");

        }
    );


/* =====================================================
   SERVER ERROR
===================================================== */

server.on(
    "error",
    (error) => {

        console.error("");
        console.error(
            "SERVER ERROR:"
        );
        console.error(error);
        console.error("");

    }
);