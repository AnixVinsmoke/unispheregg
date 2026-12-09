/* =====================================================
   JIS CAMPUS — CAMPUS FEED JAVASCRIPT
===================================================== */


/* =====================================================
   LOGIN CHECK
===================================================== */

const loggedIn = sessionStorage.getItem("loggedIn");
let userId = sessionStorage.getItem("userId");

if (loggedIn !== "true" || !userId) {
    alert("Please log in to access the campus.");
    window.location.href = "auth/login.html";
}


/* =====================================================
   USER INFORMATION
===================================================== */

let fullName =
    sessionStorage.getItem("fullName") ||
    sessionStorage.getItem("profileFullName") ||
    "Student";

let department =
    sessionStorage.getItem("department") ||
    sessionStorage.getItem("profileDepartment") ||
    "JIS Campus";
let isAdmin = sessionStorage.getItem("isAdmin") === "true";


/* =====================================================
   ELEMENTS
===================================================== */

const navProfileName = document.getElementById("navProfileName");
const sidebarName = document.getElementById("sidebarName");
const sidebarDepartment = document.getElementById("sidebarDepartment");
const profileInitial = document.getElementById("profileInitial");
const createPostInitial = document.getElementById("createPostInitial");

const openPostButton = document.getElementById("openPostButton");
const closePostButton = document.getElementById("closePostButton");
const postModal = document.getElementById("postModal");
const postContent = document.getElementById("postContent");
const postSubmitButton = document.getElementById("postSubmitButton");
const characterCount = document.getElementById("characterCount");
const postsContainer = document.getElementById("postsContainer");
const logoutButton = document.getElementById("logoutButton");

async function refreshCurrentUserProfile() {
    try {
        const response = await fetch("/api/me", {
            credentials: "include",
            cache: "no-store"
        });

        const data = await response.json();

        if (!response.ok || !data.success || !data.user) {
            throw new Error(data.message || "Failed to load profile.");
        }

        const user = data.user;

        fullName = user.fullName || "Student";
        department = user.department || "JIS Campus";

        sessionStorage.setItem("fullName", fullName);
        sessionStorage.setItem("profileFullName", fullName);
        sessionStorage.setItem("department", department);
        sessionStorage.setItem("profileDepartment", department);
        sessionStorage.setItem("course", user.course || "");
        sessionStorage.setItem("semester", user.semester || "");
        sessionStorage.setItem("section", user.section || "");
        sessionStorage.setItem("bio", user.bio || "");
        sessionStorage.setItem("profilePicture", user.profilePicture || "");

        if (navProfileName) navProfileName.textContent = fullName;
        if (sidebarName) sidebarName.textContent = fullName;
        if (sidebarDepartment) sidebarDepartment.textContent = department;

        if (profileInitial) {
            profileInitial.textContent = fullName.charAt(0).toUpperCase();
        }

        if (createPostInitial) {
            createPostInitial.textContent = fullName.charAt(0).toUpperCase();
        }

        if (typeof showSidebarPicture === "function") {
            showSidebarPicture(user.profilePicture || "");
        }
    } catch (error) {
        console.error("Profile refresh error:", error);
    }
}
/* =====================================================
   USER PROFILE
===================================================== */

function getInitial(name) {
    if (!name) return "S";
    return name.trim().charAt(0).toUpperCase();
}

function createAvatarHTML(name, pictureUrl, className) {
    const initial = escapeHTML(getInitial(name));

    if (pictureUrl) {
        return `
            <div class="${className} has-picture">
                <img src="${escapeHTML(pictureUrl)}"
                     alt="${escapeHTML(name || "Student")}'s profile picture"
                     onerror="this.remove(); this.parentElement.textContent='${initial}'">
            </div>
        `;
    }

    return `
        <div class="${className}">
            ${initial}
        </div>
    `;
}

const initial = getInitial(fullName);

if (navProfileName) navProfileName.textContent = fullName;
if (sidebarName) sidebarName.textContent = fullName;
if (sidebarDepartment) sidebarDepartment.textContent = department;
if (profileInitial) profileInitial.textContent = initial;
if (createPostInitial) createPostInitial.textContent = initial;




/* =====================================================
   COMPLETE PROFILE MODAL
===================================================== */


/* =====================================================
   COMPLETE PROFILE MODAL
===================================================== */

const completeProfileButton =
    document.getElementById("completeProfileButton");

const profileModal =
    document.getElementById("profileModal");

const closeProfileButton =
    document.getElementById("closeProfileButton");

const completeProfileForm =
    document.getElementById("completeProfileForm");

const profilePictureInput =
    document.getElementById("profilePictureInput");

const profilePicturePreview =
    document.getElementById("profilePicturePreview");

const profilePictureInitial =
    document.getElementById("profilePictureInitial");

const sidebarProfilePicture =
    document.getElementById("sidebarProfilePicture");

let selectedProfilePicture = null;
let previewObjectUrl = null;

function showSidebarPicture(pictureUrl) {
    if (!sidebarProfilePicture) return;

    if (pictureUrl) {
        sidebarProfilePicture.src = pictureUrl;
        sidebarProfilePicture.hidden = false;
        if (profileInitial) profileInitial.hidden = true;
    } else {
        sidebarProfilePicture.hidden = true;
        sidebarProfilePicture.removeAttribute("src");
        if (profileInitial) profileInitial.hidden = false;
    }
}

function showProfilePreview(pictureUrl) {
    if (!profilePicturePreview) return;

    if (pictureUrl) {
        profilePicturePreview.style.backgroundImage =
            `url("${pictureUrl}")`;
        profilePicturePreview.style.backgroundSize = "cover";
        profilePicturePreview.style.backgroundPosition = "center";

        if (profilePictureInitial) {
            profilePictureInitial.hidden = true;
        }
    } else {
        profilePicturePreview.style.backgroundImage = "none";

        if (profilePictureInitial) {
            profilePictureInitial.hidden = false;
            profilePictureInitial.textContent =
                getInitial(
                    document.getElementById("profileFullName")?.value ||
                    fullName
                );
        }
    }
}

// Show saved picture when the page loads.
showSidebarPicture(sessionStorage.getItem("profilePicture"));

// Update preview when a picture is selected.
if (profilePictureInput) {
    profilePictureInput.addEventListener("change", () => {
        const file = profilePictureInput.files[0];

        selectedProfilePicture = null;

        if (previewObjectUrl) {
            URL.revokeObjectURL(previewObjectUrl);
            previewObjectUrl = null;
        }

        if (!file) {
            showProfilePreview(
                sessionStorage.getItem("profilePicture")
            );
            return;
        }

        const allowedTypes = [
            "image/jpeg",
            "image/png",
            "image/webp"
        ];

        if (!allowedTypes.includes(file.type)) {
            alert("Please select a JPG, PNG, or WebP image.");
            profilePictureInput.value = "";
            showProfilePreview(
                sessionStorage.getItem("profilePicture")
            );
            return;
        }

        if (file.size > 2 * 1024 * 1024) {
            alert("The image must be smaller than 2 MB.");
            profilePictureInput.value = "";
            showProfilePreview(
                sessionStorage.getItem("profilePicture")
            );
            return;
        }

        selectedProfilePicture = file;
        previewObjectUrl = URL.createObjectURL(file);
        showProfilePreview(previewObjectUrl);
    });
}

function openProfileModal() {
    if (!profileModal) return;

    document.getElementById("profileFullName").value =
        sessionStorage.getItem("fullName") || "";

    document.getElementById("profileDepartment").value =
        sessionStorage.getItem("department") || "";

    document.getElementById("profileCourse").value =
        sessionStorage.getItem("course") || "";

    document.getElementById("profileSemester").value =
        sessionStorage.getItem("semester") || "";

    document.getElementById("profileSection").value =
        sessionStorage.getItem("section") || "";

    document.getElementById("profileBio").value =
        sessionStorage.getItem("bio") || "";

    if (profilePictureInput) {
        profilePictureInput.value = "";
    }

    selectedProfilePicture = null;

    if (previewObjectUrl) {
        URL.revokeObjectURL(previewObjectUrl);
        previewObjectUrl = null;
    }

    showProfilePreview(
        sessionStorage.getItem("profilePicture")
    );

    profileModal.classList.add("show");
}

function closeProfileModal() {
    profileModal?.classList.remove("show");
}

if (completeProfileButton) {
    completeProfileButton.addEventListener(
        "click",
        openProfileModal
    );
}

if (closeProfileButton) {
    closeProfileButton.addEventListener(
        "click",
        closeProfileModal
    );
}

if (profileModal) {
    profileModal.addEventListener("click", event => {
        if (event.target === profileModal) {
            closeProfileModal();
        }
    });
}

if (completeProfileForm) {
    completeProfileForm.addEventListener("submit", async event => {
        event.preventDefault();

        const updatedName =
            document.getElementById("profileFullName").value.trim();

        const updatedDepartment =
            document.getElementById("profileDepartment").value.trim();

        const course =
            document.getElementById("profileCourse").value.trim();

        const semester =
            document.getElementById("profileSemester").value.trim();

        const section =
            document.getElementById("profileSection").value.trim();

        const bio =
            document.getElementById("profileBio").value.trim();

        const saveButton =
            document.getElementById("saveProfileButton");

        if (
            !updatedName ||
            !updatedDepartment ||
            !course ||
            !semester ||
            !section
        ) {
            alert("Please fill in all required fields.");
            return;
        }

        saveButton.disabled = true;
        saveButton.textContent = "Saving...";

        try {
            // Save profile details first.
            const response = await fetch("/api/profile-setup", {
                method: "PATCH",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    fullName: updatedName,
                    department: updatedDepartment,
                    course,
                    semester,
                    section,
                    bio
                })
            });

            const data = await response.json();

            if (!response.ok || !data.success) {
                alert(data.message || "Failed to save your profile.");
                return;
            }

            // Upload a new picture, if one was selected.
            if (selectedProfilePicture) {
                const formData = new FormData();
                formData.append(
                    "profilePicture",
                    selectedProfilePicture
                );

                const pictureResponse = await fetch(
                    "/api/profile-picture",
                    {
                        method: "POST",
                        body: formData
                    }
                );

                const pictureData = await pictureResponse.json();

                if (!pictureResponse.ok || !pictureData.success) {
                    alert(
                        pictureData.message ||
                        "Profile details saved, but picture upload failed."
                    );
                    return;
                }

                sessionStorage.setItem(
                    "profilePicture",
                    pictureData.profilePicture
                );

                showSidebarPicture(pictureData.profilePicture);
            }

            // Update local profile information.
            sessionStorage.setItem("fullName", updatedName);
            sessionStorage.setItem("department", updatedDepartment);
            sessionStorage.setItem("course", course);
            sessionStorage.setItem("semester", semester);
            sessionStorage.setItem("section", section);
            sessionStorage.setItem("bio", bio);

            if (navProfileName) {
                navProfileName.textContent = updatedName;
            }

            if (sidebarName) {
                sidebarName.textContent = updatedName;
            }

            if (sidebarDepartment) {
                sidebarDepartment.textContent = updatedDepartment;
            }

            const newInitial = getInitial(updatedName);

            if (profileInitial) {
                profileInitial.textContent = newInitial;
            }

            if (createPostInitial) {
                createPostInitial.textContent = newInitial;
            }

            closeProfileModal();
            alert("Your profile has been saved successfully!");

        } catch (error) {
            console.error("Profile save error:", error);
            alert("Could not connect to the JIS Campus server.");
        } finally {
            saveButton.disabled = false;
            saveButton.textContent = "Save Profile";
        }
    });
}




/* =====================================================
   POST MODAL
===================================================== */

if (openPostButton) {
    openPostButton.addEventListener("click", () => {
        postModal?.classList.add("show");
        postContent?.focus();
    });
}

if (closePostButton) {
    closePostButton.addEventListener("click", closePostModal);
}

function closePostModal() {
    postModal?.classList.remove("show");

    if (postContent) {
        postContent.value = "";
    }

    updateCharacterCount();
}

if (postModal) {
    postModal.addEventListener("click", event => {
        if (event.target === postModal) {
            closePostModal();
        }
    });
}


/* =====================================================
   CHARACTER COUNTER
===================================================== */

function updateCharacterCount() {
    if (!postContent || !characterCount) return;

    characterCount.textContent =
        `${postContent.value.length} / 1000`;
}

if (postContent) {
    postContent.addEventListener("input", updateCharacterCount);
}


/* =====================================================
   CREATE POST
===================================================== */
const postImageInput = document.getElementById("postImageInput");
const selectedImageName = document.getElementById("selectedImageName");
const postImagePreview = document.getElementById("postImagePreview");

// Show the selected image
postImageInput?.addEventListener("change", () => {
    const file = postImageInput.files?.[0];

    if (!file) {
        selectedImageName.textContent = "No image selected";
        postImagePreview.style.display = "none";
        postImagePreview.removeAttribute("src");
        return;
    }

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
        alert("Please select a JPG, PNG, or WebP image.");
        postImageInput.value = "";
        return;
    }

    if (file.size > 5 * 1024 * 1024) {
        alert("Image must be smaller than 5 MB.");
        postImageInput.value = "";
        return;
    }

    selectedImageName.textContent = file.name;
    postImagePreview.src = URL.createObjectURL(file);
    postImagePreview.style.display = "block";
});

// Create post with optional image
if (postSubmitButton) {
    postSubmitButton.addEventListener("click", async () => {
        const content = postContent.value.trim();
        const image = postImageInput?.files?.[0];

        if (!content && !image) {
            alert("Write something or choose a photo.");
            return;
        }

        if (content.length > 1000) {
            alert("Your post cannot exceed 1000 characters.");
            return;
        }

        try {
            postSubmitButton.disabled = true;
            postSubmitButton.textContent = "Posting...";

            const formData = new FormData();
            formData.append("content", content);

            if (image) {
                formData.append("postImage", image);
            }

            const response = await fetch("/api/posts", {
                method: "POST",
                body: formData
            });

            const data = await response.json();

            if (!response.ok || !data.success) {
                alert(data.message || "Unable to create post.");
                return;
            }

            closePostModal();
            await loadPosts();

        } catch (error) {
            console.error("Create post error:", error);
            alert("Could not connect to the JIS Campus server.");
        } finally {
            postSubmitButton.disabled = false;
            postSubmitButton.textContent = "Post";
        }
    });
}
/* =====================================================
   LOAD POSTS
===================================================== */

async function loadPosts() {
    if (!postsContainer) return;

    postsContainer.innerHTML = `
        <div class="feed-empty">
            <div>⏳</div>
            <h3>Loading your campus feed...</h3>
        </div>
    `;

    try {
        const response = await fetch("/api/posts");
        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(data.message || "Failed to load posts.");
        }

        renderPosts(data.posts || []);

        // Load saved likes and comments for each post.
        await Promise.all(
            (data.posts || []).map(post => loadPostStats(post.id))
        );

    } catch (error) {
        console.error("Load posts error:", error);

        postsContainer.innerHTML = `
            <div class="feed-empty">
                <div>⚠️</div>
                <h3>Unable to load the feed.</h3>
                <p>Please refresh the page and try again.</p>
                <button class="feed-retry-button" onclick="loadPosts()">
                    Try again
                </button>
            </div>
        `;
    }
}


/* =====================================================
   RENDER POSTS
===================================================== */

function renderPosts(posts) {
    if (!postsContainer) return;

    if (!posts || posts.length === 0) {
        postsContainer.innerHTML = `
            <div class="feed-empty">
                <div>🏫</div>
                <h3>Your campus is quiet.</h3>
                <p>
                    Be the first to share something
                    with your campus community.
                </p>
            </div>
        `;
        return;
    }

    postsContainer.innerHTML = posts
        .map(post => createPostHTML(post))
        .join("");
}


/* =====================================================
   CREATE POST HTML
===================================================== */

function createPostHTML(post) {
    const authorName = post.full_name || "JIS Student";
    const authorInitial = getInitial(authorName);
    const time = formatPostTime(post.created_at);

    const isOwnPost =
        String(post.user_id) === String(userId);

    return `
        <article class="post-card" data-post-id="${Number(post.id)}">

           <div class="post-header">

    <div
        class="post-profile-trigger"
        data-profile-user-id="${Number(post.user_id)}"
        role="button"
        tabindex="0"
    >
        ${createAvatarHTML(
            authorName,
            post.profile_picture,
            "post-avatar"
        )}

        <div class="post-author">
            <strong>${escapeHTML(authorName)}</strong>
            <span>
                ${escapeHTML(post.department || "JIS Campus")}
                •
                ${escapeHTML(post.course || "Student")}
                •
                ${escapeHTML(time)}
            </span>
        </div>
    </div>
                ${
                    isOwnPost || isAdmin
                        ? `
                            <button
                                class="post-menu delete-post-button"
                                data-post-id="${Number(post.id)}"
                                title="Delete post"
                                aria-label="Delete post"
                            >⋯</button>
                        `
                        : ""
                }
            </div>

            <div class="post-body">
               ${post.content ? `<p>${escapeHTML(post.content)}</p>` : ""}
${post.image_url ? `<img src="${escapeHTML(post.image_url)}" alt="Post image" class="post-image">` : ""}
            </div>

            <div class="post-stats">
                <button
                    class="likes-count-button"
                    data-post-id="${Number(post.id)}"
                    type="button"
                >
                    ❤️ <span class="likes-count">0</span>
                </button>

                <button
                    class="comments-count-button"
                    data-post-id="${Number(post.id)}"
                    type="button"
                >
                    <span class="comments-count">0</span> comments
                </button>
            </div>

            <div class="post-actions">
                <button
                    class="like-button"
                    data-post-id="${Number(post.id)}"
                    type="button"
                    aria-pressed="false"
                >
                    ❤️ Like
                </button>

                <button
                    class="comment-toggle-button"
                    data-post-id="${Number(post.id)}"
                    type="button"
                >
                    💬 Comment
                </button>

                <button
                    class="share-button"
                    data-post-id="${Number(post.id)}"
                    type="button"
                >
                    ↗ Share
                </button>
            </div>

            <div class="post-likes-list" hidden></div>

            <section class="comments-panel" hidden>
                <div class="comments-list">
                    <p class="comments-loading">Open comments to view them.</p>
                </div>

                <form class="comment-form" data-post-id="${Number(post.id)}">
                    <input
                        class="comment-input"
                        type="text"
                        maxlength="1000"
                        placeholder="Write a comment..."
                        aria-label="Write a comment"
                        required
                    >
                    <button type="submit" class="comment-submit-button">
                        Send
                    </button>
                </form>
            </section>
        </article>
    `;
}


/* =====================================================
   LOAD LIKE AND COMMENT COUNTS
===================================================== */

async function loadPostStats(postId) {
    const card = document.querySelector(
        `.post-card[data-post-id="${Number(postId)}"]`
    );

    if (!card) return;

    try {
        const [likesResponse, commentsResponse] = await Promise.all([
            fetch(`/api/posts/${postId}/likes`),
            fetch(`/api/posts/${postId}/comments`)
        ]);

        const likesData = await likesResponse.json();
        const commentsData = await commentsResponse.json();

        if (likesResponse.ok && likesData.success) {
            const likes = likesData.likes || [];
            const count = card.querySelector(".likes-count");
            const button = card.querySelector(".like-button");

            if (count) count.textContent = likes.length;

            const liked = likes.some(
                like => String(like.user_id) === String(userId)
            );

            if (button) {
                button.classList.toggle("liked", liked);
                button.setAttribute("aria-pressed", String(liked));
                button.innerHTML = liked ? "❤️ Liked" : "❤️ Like";
            }
        }

        if (commentsResponse.ok && commentsData.success) {
            const comments = commentsData.comments || [];
            const count = card.querySelector(".comments-count");

            if (count) count.textContent = comments.length;
        }

    } catch (error) {
        console.error("Could not load post stats:", error);
    }
}


/* =====================================================
   LIKE / UNLIKE POSTS
===================================================== */

document.addEventListener("click", async event => {
    const button = event.target.closest(".like-button");
    if (!button) return;

    const postId = button.dataset.postId;
    const card = button.closest(".post-card");

    if (!postId || !card || button.disabled) return;

    button.disabled = true;

    try {
        const response = await fetch(`/api/posts/${postId}/like`, {
            method: "POST"
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
            alert(data.message || "Unable to update like.");
            return;
        }

        button.classList.toggle("liked", data.liked);
        button.setAttribute("aria-pressed", String(data.liked));
        button.innerHTML = data.liked ? "❤️ Liked" : "❤️ Like";

        const count = card.querySelector(".likes-count");
        if (count) count.textContent = data.count;

    } catch (error) {
        console.error("Like error:", error);
        alert("Could not connect to the server.");
    } finally {
        button.disabled = false;
    }
});


/* =====================================================
   SHOW / HIDE COMMENTS
===================================================== */

document.addEventListener("click", async event => {
    const button = event.target.closest(
        ".comment-toggle-button, .comments-count-button"
    );

    if (!button) return;

    const card = button.closest(".post-card");
    if (!card) return;

    const panel = card.querySelector(".comments-panel");
    if (!panel) return;

    const isOpening = panel.hidden;
    panel.hidden = !isOpening;

    if (isOpening) {
        await loadComments(card.dataset.postId, card);
        card.querySelector(".comment-input")?.focus();
    }
});


/* =====================================================
   LOAD COMMENTS
===================================================== */

async function loadComments(postId, card) {
    const list = card.querySelector(".comments-list");
    if (!list) return;

    list.innerHTML = `<p class="comments-loading">Loading comments...</p>`;

    try {
        const response = await fetch(`/api/posts/${postId}/comments`);
        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(data.message || "Unable to load comments.");
        }

        const comments = data.comments || [];

        if (comments.length === 0) {
            list.innerHTML = `
                <p class="no-comments">
                    No comments yet. Start the conversation!
                </p>
            `;
        } else {
            list.innerHTML = comments.map(comment => {
                const commentName = comment.full_name || "JIS Student";
                const canDelete =
                    String(comment.user_id) === String(userId) || isAdmin;

                return `
                    <div class="comment-item" data-comment-id="${Number(comment.id)}">
                        ${createAvatarHTML(
    commentName,
    comment.profile_picture,
    "comment-avatar"
)}
                        <div class="comment-content">
                            <div class="comment-heading">
                                <strong>${escapeHTML(commentName)}</strong>
                                <span>${escapeHTML(formatPostTime(comment.created_at))}</span>
                            </div>
                            <p>${escapeHTML(comment.content)}</p>
                        </div>

                        ${
                            canDelete
                                ? `
                                    <button
                                        class="delete-comment-button"
                                        data-comment-id="${Number(comment.id)}"
                                        title="Delete comment"
                                        aria-label="Delete comment"
                                    >×</button>
                                `
                                : ""
                        }
                    </div>
                `;
            }).join("");
        }

        const count = card.querySelector(".comments-count");
        if (count) count.textContent = comments.length;

    } catch (error) {
        console.error("Load comments error:", error);
        list.innerHTML = `
            <p class="comments-error">
                Unable to load comments. Please try again.
            </p>
        `;
    }
}


/* =====================================================
   ADD COMMENT
===================================================== */

document.addEventListener("submit", async event => {
    const form = event.target.closest(".comment-form");
    if (!form) return;

    event.preventDefault();

    const postId = form.dataset.postId;
    const input = form.querySelector(".comment-input");
    const button = form.querySelector(".comment-submit-button");
    const content = input.value.trim();
    const card = form.closest(".post-card");

    if (!content) {
        input.focus();
        return;
    }

    if (content.length > 1000) {
        alert("Your comment cannot exceed 1000 characters.");
        return;
    }

    button.disabled = true;
    button.textContent = "Sending...";

    try {
        const response = await fetch(`/api/posts/${postId}/comments`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ content })
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
            alert(data.message || "Unable to add comment.");
            return;
        }

        input.value = "";
        await loadComments(postId, card);

    } catch (error) {
        console.error("Add comment error:", error);
        alert("Could not connect to the server.");
    } finally {
        button.disabled = false;
        button.textContent = "Send";
    }
});


/* =====================================================
   DELETE COMMENT
===================================================== */

document.addEventListener("click", async event => {
    const button = event.target.closest(".delete-comment-button");
    if (!button) return;

    const commentId = button.dataset.commentId;
    const card = button.closest(".post-card");

    if (!confirm("Delete this comment?")) return;

    button.disabled = true;

    try {
        const response = await fetch(`/api/comments/${commentId}`, {
            method: "DELETE"
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
            alert(data.message || "Unable to delete comment.");
            return;
        }

        await loadComments(card.dataset.postId, card);

    } catch (error) {
        console.error("Delete comment error:", error);
        alert("Could not connect to the server.");
    } finally {
        button.disabled = false;
    }
});


/* =====================================================
   SHOW WHO LIKED A POST
===================================================== */

document.addEventListener("click", async event => {
    const button = event.target.closest(".likes-count-button");
    if (!button) return;

    const card = button.closest(".post-card");
    const postId = button.dataset.postId;
    const list = card.querySelector(".post-likes-list");

    if (!list) return;

    if (!list.hidden) {
        list.hidden = true;
        return;
    }

    list.hidden = false;
    list.innerHTML = "<p>Loading likes...</p>";

    try {
        const response = await fetch(`/api/posts/${postId}/likes`);
        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(data.message || "Unable to load likes.");
        }

        const likes = data.likes || [];

        if (likes.length === 0) {
            list.innerHTML = "<p>No likes yet.</p>";
        } else {
            list.innerHTML = `
                <strong>Liked by</strong>
                <div class="likes-people">
                    ${likes.map(like => `
                        <span class="like-person">
                            ${escapeHTML(like.full_name || "JIS Student")}
                        </span>
                    `).join("")}
                </div>
            `;
        }

    } catch (error) {
        console.error("Load likes error:", error);
        list.innerHTML = "<p>Unable to load likes.</p>";
    }
});


/* =====================================================
   SHARE POST
===================================================== */

document.addEventListener("click", async event => {
    const button = event.target.closest(".share-button");
    if (!button) return;

    const postId = button.dataset.postId;
    const shareUrl = `${window.location.origin}/campus.html#post-${postId}`;

    const shareData = {
        title: "JIS Campus",
        text: "Check out this post on JIS Campus!",
        url: shareUrl
    };

    try {
        if (navigator.share) {
            await navigator.share(shareData);
        } else if (navigator.clipboard && window.isSecureContext) {
            await navigator.clipboard.writeText(shareUrl);
            alert("Post link copied!");
        } else {
            window.prompt("Copy this post link:", shareUrl);
        }
    } catch (error) {
        if (error.name !== "AbortError") {
            console.error("Share error:", error);
            alert("Unable to share this post.");
        }
    }
});


/* =====================================================
   DELETE POST
===================================================== */

document.addEventListener("click", async event => {
    const button = event.target.closest(".delete-post-button");
    if (!button) return;

    const postId = button.dataset.postId;

    if (!confirm("Delete this post?")) return;

    button.disabled = true;

    try {
        const response = await fetch(`/api/posts/${postId}`, {
            method: "DELETE"
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
            alert(data.message || "Unable to delete post.");
            return;
        }

        await loadPosts();

    } catch (error) {
        console.error("Delete post error:", error);
        alert("Could not connect to the server.");
    } finally {
        button.disabled = false;
    }
});


/* =====================================================
   ESCAPE HTML
===================================================== */

function escapeHTML(value) {
    const div = document.createElement("div");
    div.textContent = value ?? "";
    return div.innerHTML;
}


/* =====================================================
   FORMAT POST TIME
===================================================== */

function formatPostTime(timestamp) {
    if (!timestamp) return "Just now";

    const date = new Date(timestamp.replace(" ", "T") + "Z");

    if (Number.isNaN(date.getTime())) {
        return "Recently";
    }

    const seconds = Math.floor((Date.now() - date.getTime()) / 1000);

    if (seconds < 60) return "Just now";

    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes}m ago`;

    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}h ago`;

    const days = Math.floor(hours / 24);
    if (days < 7) return `${days}d ago`;

    return date.toLocaleDateString();
}


/* =====================================================
   LOGOUT
===================================================== */

if (logoutButton) {
    logoutButton.addEventListener("click", () => {
        if (!confirm("Are you sure you want to logout?")) return;

        sessionStorage.clear();
        window.location.href = "index.html";
    });
}


/* =====================================================
   INITIAL FEED LOAD
===================================================== */

refreshCurrentUserProfile().finally(() => {
    loadPosts();
});



/* ==========================================
   CAMPUS FEATURES: EVENTS, CLUBS, LOST & FOUND,
   NOTIFICATIONS
========================================== */

(() => {
    const feed = document.querySelector(".campus-feed");
    if (!feed || document.getElementById("campusFeatures")) return;

    const panel = document.createElement("section");
    panel.id = "campusFeatures";
    panel.style.cssText = "display:none; margin-top:24px;";

    panel.innerHTML = `
        <div style="background:white;padding:24px;border-radius:16px;
                    box-shadow:0 4px 18px #0000000d;">
            <button id="featuresBack" type="button"
                style="border:0;background:none;cursor:pointer;
                       color:#555;margin-bottom:16px;">
                ← Back to feed
            </button>
            <h2 id="featureTitle" style="margin:0 0 20px;"></h2>
            <div id="featureContent"></div>
        </div>
    `;

    feed.appendChild(panel);

    const content = document.getElementById("featureContent");
    const title = document.getElementById("featureTitle");

    const styleButton =
        "padding:10px 16px;border:0;border-radius:8px;" +
        "background:#4f46e5;color:white;cursor:pointer;";

    function escapeText(value) {
        const div = document.createElement("div");
        div.textContent = value ?? "";
        return div.innerHTML;
    }

    function showMessage(message) {
        content.innerHTML = `<p>${escapeText(message)}</p>`;
    }

    async function api(url, options = {}) {
        const response = await fetch(url, {
            credentials: "include",
            headers: {
                "Content-Type": "application/json",
                ...(options.headers || {})
            },
            ...options
        });

        const data = await response.json();

        if (!response.ok || data.success === false) {
            throw new Error(data.message || "Request failed.");
        }

        return data;
    }

    function showPanel(name) {
        panel.style.display = "block";
        document.getElementById("postsContainer").style.display = "none";
        document.querySelector(".create-post-card").style.display = "none";
        document.querySelector(".feed-header").style.display = "none";

        title.textContent = name;
        content.innerHTML = "<p>Loading...</p>";

        if (name === "Events") loadEvents();
        if (name === "Clubs") loadClubs();
        if (name === "Lost & Found") loadLostFound();
        if (name === "Notifications") loadNotifications();
    }

    function showFeed() {
        panel.style.display = "none";
        document.getElementById("postsContainer").style.display = "";
        document.querySelector(".create-post-card").style.display = "";
        document.querySelector(".feed-header").style.display = "";
        history.replaceState(null, "", "campus.html");
    }

    document.getElementById("featuresBack")
        .addEventListener("click", showFeed);

    // Make existing navigation links open the feature panels.
    document.querySelectorAll('a[href="#events"], a[href="#clubs"], a[href="#lost-found"], a[href="#notifications"]')
        .forEach(link => {
            link.addEventListener("click", event => {
                event.preventDefault();

                const href = link.getAttribute("href");
                const name = {
                    "#events": "Events",
                    "#clubs": "Clubs",
                    "#lost-found": "Lost & Found",
                    "#notifications": "Notifications"
                }[href];

                showPanel(name);
                history.replaceState(null, "", href);
            });
        });

    // Notification bell
    document.getElementById("notificationButton")
    ?.addEventListener("click", () => showPanel("Notifications"));
    /* EVENTS */
    /* EVENTS */

    async function loadEvents() {
        try {
            const data = await api("/api/events");
            const events = data.events || [];

            content.innerHTML = `
                <form id="eventForm" style="display:grid;gap:10px;
                    margin-bottom:24px;">
                    <h3>Create an event</h3>
                    <input name="title" placeholder="Event title" required>
                    <textarea name="description" placeholder="Description"></textarea>
                    <input name="eventDate" type="date" required>
                    <input name="eventTime" type="time">
                    <input name="location" placeholder="Location">
                    <button style="${styleButton}">Create Event</button>
                </form>
                <div id="eventList"></div>
            `;

            const list = document.getElementById("eventList");

            if (!events.length) {
                list.innerHTML = "<p>No events yet. Create the first one!</p>";
            } else {
                list.innerHTML = events.map(event => `
                    <article style="border-top:1px solid #eee;padding:16px 0;">
                        <h3>${escapeText(event.title)}</h3>
                        <p>${escapeText(event.description)}</p>
                        <p>📅 ${escapeText(event.event_date || "")}
                           ${escapeText(event.event_time || "")}</p>
                        <p>📍 ${escapeText(event.location || "Location not specified")}</p>
                        ${event.created_by == userId || isAdmin
                            ? `<button data-delete-event="${event.id}"
                                style="${styleButton}background:#dc2626;">
                                Delete
                               </button>` : ""}
                    </article>
                `).join("");
            }

            document.getElementById("eventForm")
                .addEventListener("submit", async event => {
                    event.preventDefault();
                    const form = event.currentTarget;
                    const values = Object.fromEntries(new FormData(form));

                    try {
                        await api("/api/events", {
                            method: "POST",
                            body: JSON.stringify(values)
                        });
                        loadEvents();
                    } catch (error) {
                        alert(error.message);
                    }
                });

            list.querySelectorAll("[data-delete-event]").forEach(button => {
                button.addEventListener("click", async () => {
                    if (!confirm("Delete this event?")) return;
                    try {
                        await api(`/api/events/${button.dataset.deleteEvent}`, {
                            method: "DELETE"
                        });
                        loadEvents();
                    } catch (error) {
                        alert(error.message);
                    }
                });
            });
        } catch (error) {
            showMessage(error.message);
        }
    }

    /* CLUBS */

    async function loadClubs() {
        try {
            const data = await api("/api/clubs");
            const clubs = data.clubs || [];

            content.innerHTML = `
                <form id="clubForm" style="display:grid;gap:10px;
                    margin-bottom:24px;">
                    <h3>Create a club</h3>
                    <input name="name" placeholder="Club name" required>
                    <textarea name="description" placeholder="Club description"></textarea>
                    <button style="${styleButton}">Create Club</button>
                </form>
                <div id="clubList"></div>
            `;

            const list = document.getElementById("clubList");

            list.innerHTML = clubs.length ? clubs.map(club => `
                <article style="border-top:1px solid #eee;padding:16px 0;">
                    <h3>${escapeText(club.name)}</h3>
                    <p>${escapeText(club.description || "")}</p>
                    <p>Members: ${Number(club.member_count || 0)}</p>
                    <button data-join-club="${club.id}"
                        style="${styleButton}">Join Club</button>
                    ${club.created_by == userId || isAdmin
                        ? `<button data-delete-club="${club.id}"
                            style="${styleButton}background:#dc2626;">
                            Delete
                           </button>` : ""}
                </article>
            `).join("") : "<p>No clubs yet. Create the first one!</p>";

            document.getElementById("clubForm")
                .addEventListener("submit", async event => {
                    event.preventDefault();
                    const values = Object.fromEntries(new FormData(event.currentTarget));

                    try {
                        await api("/api/clubs", {
                            method: "POST",
                            body: JSON.stringify(values)
                        });
                        loadClubs();
                    } catch (error) {
                        alert(error.message);
                    }
                });

            list.querySelectorAll("[data-join-club]").forEach(button => {
                button.addEventListener("click", async () => {
                    try {
                        await api(`/api/clubs/${button.dataset.joinClub}/join`, {
                            method: "POST",
                            body: JSON.stringify({})
                        });
                        alert("You joined the club!");
                        loadClubs();
                    } catch (error) {
                        alert(error.message);
                    }
                });
            });

            list.querySelectorAll("[data-delete-club]").forEach(button => {
                button.addEventListener("click", async () => {
                    if (!confirm("Delete this club?")) return;
                    try {
                        await api(`/api/clubs/${button.dataset.deleteClub}`, {
                            method: "DELETE"
                        });
                        loadClubs();
                    } catch (error) {
                        alert(error.message);
                    }
                });
            });
        } catch (error) {
            showMessage(error.message);
        }
    }

    /* LOST & FOUND */

    async function loadLostFound() {
        try {
            const data = await api("/api/lost-found");
            const items = data.items || data.posts || [];

            content.innerHTML = `
                <form id="lostForm" style="display:grid;gap:10px;
                    margin-bottom:24px;">
                    <h3>Report a lost or found item</h3>
                    <input name="title" placeholder="Item name" required>
                    <textarea name="description" placeholder="Description"></textarea>
                    <select name="itemType" required>
                        <option value="lost">I lost this</option>
                        <option value="found">I found this</option>
                    </select>
                    <input name="location" placeholder="Where was it lost/found?">
                    <input name="contact" placeholder="Contact information">
                    <button style="${styleButton}">Submit Report</button>
                </form>
                <div id="lostList"></div>
            `;

            const list = document.getElementById("lostList");

            list.innerHTML = items.length ? items.map(item => `
                <article style="border-top:1px solid #eee;padding:16px 0;">
                    <span style="font-weight:bold;color:#4f46e5;">
                        ${escapeText(item.item_type || item.itemType || "")}
                    </span>
                    <h3>${escapeText(item.title)}</h3>
                    <p>${escapeText(item.description || "")}</p>
                    <p>📍 ${escapeText(item.location || "Not specified")}</p>
                    <p>Contact: ${escapeText(item.contact || "Not provided")}</p>
                    <p>Status: ${escapeText(item.status || "open")}</p>
                    ${item.created_by == userId || isAdmin
                        ? `<button data-resolve-item="${item.id}"
                            style="${styleButton}">Mark Resolved</button>
                           <button data-delete-item="${item.id}"
                            style="${styleButton}background:#dc2626;">
                            Delete
                           </button>` : ""}
                </article>
            `).join("") : "<p>No lost or found reports yet.</p>";

            document.getElementById("lostForm")
                .addEventListener("submit", async event => {
                    event.preventDefault();
                    const values = Object.fromEntries(new FormData(event.currentTarget));

                    try {
                        await api("/api/lost-found", {
                            method: "POST",
                            body: JSON.stringify(values)
                        });
                        loadLostFound();
                    } catch (error) {
                        alert(error.message);
                    }
                });

            list.querySelectorAll("[data-resolve-item]").forEach(button => {
                button.addEventListener("click", async () => {
                    try {
                        await api(`/api/lost-found/${button.dataset.resolveItem}/resolve`, {
                            method: "PATCH",
                            body: JSON.stringify({ status: "resolved" })
                        });
                        loadLostFound();
                    } catch (error) {
                        alert(error.message);
                    }
                });
            });

            list.querySelectorAll("[data-delete-item]").forEach(button => {
                button.addEventListener("click", async () => {
                    if (!confirm("Delete this report?")) return;
                    try {
                        await api(`/api/lost-found/${button.dataset.deleteItem}`, {
                            method: "DELETE"
                        });
                        loadLostFound();
                    } catch (error) {
                        alert(error.message);
                    }
                });
            });
        } catch (error) {
            showMessage(error.message);
        }
    }


function formatNotificationTime(dateString) {

    if (!dateString) return "";

    const date =
        new Date(dateString.replace(" ", "T"));

    if (Number.isNaN(date.getTime())) {
        return dateString;
    }

    const now = new Date();

    const seconds =
        Math.floor((now - date) / 1000);

    if (seconds < 60) {
        return "Just now";
    }

    const minutes =
        Math.floor(seconds / 60);

    if (minutes < 60) {
        return `${minutes} minute${minutes === 1 ? "" : "s"} ago`;
    }

    const hours =
        Math.floor(minutes / 60);

    if (hours < 24) {
        return `${hours} hour${hours === 1 ? "" : "s"} ago`;
    }

    const days =
        Math.floor(hours / 24);

    if (days === 1) {
        return "Yesterday";
    }

    if (days < 7) {
        return `${days} days ago`;
    }

    return date.toLocaleDateString();
}


function updateNotificationBadge(notifications) {

    const badge =
        document.getElementById("notificationBadge");

    if (!badge) return;

    const unreadCount =
        notifications.filter(
            note => !note.is_read
        ).length;

    if (unreadCount === 0) {

        badge.hidden = true;
        badge.textContent = "0";

        return;
    }

    badge.hidden = false;

    badge.textContent =
        unreadCount > 99
            ? "99+"
            : unreadCount;
}


   /* NOTIFICATIONS */

async function loadNotifications() {
    try {
        const data = await api("/api/notifications");
        const notifications = data.notifications || [];

        updateNotificationBadge(notifications);

        content.innerHTML = `
            <div class="notifications-header">

                <div>
                    <span class="notifications-kicker">
                        CAMPUS UPDATES
                    </span>

                    <p>
                        Stay updated with activity on your posts.
                    </p>
                </div>

                <button
                    id="markAllRead"
                    class="notification-mark-all"
                    type="button"
                >
                    ✓ Mark all as read
                </button>

            </div>

            <div
                id="notificationList"
                class="notification-list"
            ></div>
        `;

        const list =
            document.getElementById("notificationList");

        list.innerHTML = notifications.length
            ? notifications.map(note => {

                const time =
                    formatNotificationTime(note.created_at);

                return `
                    <article
                        class="
                            notification-item
                            ${note.is_read ? "is-read" : "is-unread"}
                        "
                        data-post-id="${Number(note.post_id || 0)}"
                    >

                        <div class="notification-avatar">
                            ${createAvatarHTML(
                                note.actor_name || "JIS Student",
                                note.actor_profile_picture || "",
                                "notification-avatar-image"
                            )}
                        </div>

                        <div class="notification-body">

                            <p class="notification-message">
                                ${escapeText(note.message)}
                            </p>

                            <span class="notification-time">
                                ${escapeText(time)}
                            </span>

                            <div class="notification-actions">

                                ${
                                    !note.is_read
                                        ? `
                                            <button
                                                data-read-note="${note.id}"
                                                class="notification-read-button"
                                                type="button"
                                            >
                                                Mark read
                                            </button>
                                        `
                                        : ""
                                }

                                <button
                                    data-delete-note="${note.id}"
                                    class="notification-delete-button"
                                    type="button"
                                >
                                    Delete
                                </button>

                            </div>

                        </div>

                    </article>
                `;

            }).join("")
            : `
                <div class="notification-empty">
                    <div style="font-size:28px;margin-bottom:8px;">
                        🔔
                    </div>

                    <strong>No notifications yet</strong>

                    <p>
                        Activity on your posts will appear here.
                    </p>
                </div>
            `;


        /* --------------------------------
           CLICK NOTIFICATION → OPEN POST
        -------------------------------- */

        list.querySelectorAll(".notification-item")
            .forEach(item => {

                item.addEventListener("click", async event => {

                    /*
                     * Don't open the post when the user
                     * clicks Mark read or Delete.
                     */
                    if (
                        event.target.closest(
                            ".notification-read-button, .notification-delete-button"
                        )
                    ) {
                        return;
                    }

                    const postId =
                        Number(item.dataset.postId);

                    if (!postId) {
                        return;
                    }

                    /*
                     * Mark notification as read
                     * when the user opens it.
                     */
                    const notificationId =
                        item.dataset.notificationId;

                    if (
                        notificationId &&
                        item.classList.contains("is-unread")
                    ) {
                        try {
                            await api(
                                `/api/notifications/${notificationId}/read`,
                                {
                                    method: "PATCH",
                                    body: JSON.stringify({})
                                }
                            );
                        } catch (error) {
                            console.error(
                                "Could not mark notification as read:",
                                error
                            );
                        }
                    }

                    openNotificationPost(postId);
                });

            });


        /* --------------------------------
           MARK ALL AS READ
        -------------------------------- */

        document
            .getElementById("markAllRead")
            ?.addEventListener("click", async () => {

                try {

                    await api(
                        "/api/notifications/read-all",
                        {
                            method: "PATCH",
                            body: JSON.stringify({})
                        }
                    );

                    loadNotifications();

                } catch (error) {

                    alert(error.message);

                }

            });


        /* --------------------------------
           MARK ONE AS READ
        -------------------------------- */

        list
            .querySelectorAll("[data-read-note]")
            .forEach(button => {

                button.addEventListener(
                    "click",
                    async event => {

                        event.stopPropagation();

                        try {

                            await api(
                                `/api/notifications/${button.dataset.readNote}/read`,
                                {
                                    method: "PATCH",
                                    body: JSON.stringify({})
                                }
                            );

                            loadNotifications();

                        } catch (error) {

                            alert(error.message);

                        }

                    }
                );

            });


        /* --------------------------------
           DELETE NOTIFICATION
        -------------------------------- */

        list
            .querySelectorAll("[data-delete-note]")
            .forEach(button => {

                button.addEventListener(
                    "click",
                    async event => {

                        event.stopPropagation();

                        try {

                            await api(
                                `/api/notifications/${button.dataset.deleteNote}`,
                                {
                                    method: "DELETE"
                                }
                            );

                            loadNotifications();

                        } catch (error) {

                            alert(error.message);

                        }

                    }
                );

            });


    } catch (error) {

        showMessage(error.message);

    }
}


/* =========================================
   OPEN POST FROM NOTIFICATION
========================================= */

async function openNotificationPost(postId) {

    if (!postId) return;

    try {

        /*
         * Return to the normal campus feed.
         */
        showFeed();

        /*
         * Reload posts so the target post exists
         * in the DOM.
         */
        await loadPosts();

        /*
         * Find the exact post.
         */
        const post = document.querySelector(
            `.post-card[data-post-id="${Number(postId)}"]`
        );

        if (!post) {

            alert("The post could not be found.");

            return;
        }

        /*
         * Scroll directly to it.
         */
        post.scrollIntoView({
            behavior: "smooth",
            block: "center"
        });

        /*
         * Temporarily highlight the post.
         */
        post.classList.add(
            "notification-post-highlight"
        );

        setTimeout(() => {

            post.classList.remove(
                "notification-post-highlight"
            );

        }, 2500);

    } catch (error) {

        console.error(
            "Open notification post error:",
            error
        );

        alert("Could not open the post.");

    }
}

   // =====================================================
// VIEW PROFILE / MY PROFILE
// =====================================================

document.querySelectorAll('a[href="#profile"]').forEach(link => {

    link.addEventListener("click", event => {

        event.preventDefault();

        openMyProfile();

    });

});

/* =====================================================
   MY PROFILE PAGE
===================================================== */

const myProfilePage = document.getElementById("myProfilePage");
const myProfileName = document.getElementById("myProfileName");
const myProfileAcademic = document.getElementById("myProfileAcademic");
const myProfileSemester = document.getElementById("myProfileSemester");
const myProfileBio = document.getElementById("myProfileBio");
const myProfileInitial = document.getElementById("myProfileInitial");
const myProfilePicture = document.getElementById("myProfilePicture");
const myProfilePostCount = document.getElementById("myProfilePostCount");
const myProfileLikeCount = document.getElementById("myProfileLikeCount");
const myProfilePosts = document.getElementById("myProfilePosts");
const editProfileButton = document.getElementById("editProfileButton");


/* -----------------------------------------------------
   SHOW PROFILE PAGE
----------------------------------------------------- */

async function openMyProfile(profileUserId = userId) {
    if (!myProfilePage) return;

    const postsContainer = document.getElementById("postsContainer");
    const createPostCard = document.querySelector(".create-post-card");
    const feedHeader = document.querySelector(".feed-header");
    const campusFeatures = document.getElementById("campusFeatures");

    if (postsContainer) {
        postsContainer.style.display = "none";
    }

    if (createPostCard) {
        createPostCard.style.display = "none";
    }

    if (feedHeader) {
        feedHeader.style.display = "none";
    }

    if (campusFeatures) {
        campusFeatures.style.display = "none";
    }

   myProfilePage.style.display = "flex";

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });

   await loadMyProfile(profileUserId);
}

// =====================================================
// OPEN PROFILE FROM POST
// =====================================================

document.addEventListener("click", event => {

    const profileTrigger =
        event.target.closest(".post-profile-trigger");

    if (!profileTrigger) return;

    const profileUserId =
        profileTrigger.dataset.profileUserId;

    if (!profileUserId) return;

    openMyProfile(profileUserId);

});


/* -----------------------------------------------------
   LOAD PROFILE DATA
----------------------------------------------------- */
async function loadMyProfile(profileUserId = userId) {

    try {

        const isOwnProfile =
            String(profileUserId) === String(userId);

        let response;

        /*
         * Own profile → /api/me
         * Other student's profile → public profile API
         */
        if (isOwnProfile) {

            response = await fetch("/api/me", {
                credentials: "include",
                cache: "no-store"
            });

        } else {

            response = await fetch(
                `/api/users/${encodeURIComponent(profileUserId)}/profile`,
                {
                    credentials: "include",
                    cache: "no-store"
                }
            );
        }

        const data = await response.json();

        if (!response.ok || !data.success || !data.user) {
            throw new Error(
                data.message || "Unable to load profile."
            );
        }

        const user = data.user;

        /*
         * /api/me uses camelCase.
         * Public profile API uses database column names.
         * Support both.
         */

        const name =
            user.fullName ||
            user.full_name ||
            "Student";

        const department =
            user.department ||
            "JIS Campus";

        const course =
            user.course ||
            "Student";

        const semester =
            user.semester ||
            "";

        const section =
            user.section ||
            "";

        const bio =
            user.bio ||
            "";

        const profilePicture =
            user.profilePicture ||
            user.profile_picture ||
            "";


        /* =================================================
           PROFILE DETAILS
        ================================================= */

        if (myProfileName) {
            myProfileName.textContent = name;
        }

        if (myProfileAcademic) {
            myProfileAcademic.textContent =
                `${department} • ${course}`;
        }

        if (myProfileSemester) {
            myProfileSemester.textContent =
                `${semester ? "Semester " + semester : "Semester not set"}${section ? " • Section " + section : ""}`;
        }

        if (myProfileBio) {
            myProfileBio.textContent =
                bio || "No bio added yet.";
        }


        /* =================================================
           PROFILE PICTURE
        ================================================= */

        if (profilePicture) {

            myProfilePicture.src = profilePicture;
            myProfilePicture.hidden = false;

            if (myProfileInitial) {
                myProfileInitial.hidden = true;
            }

        } else {

            myProfilePicture.hidden = true;

            if (myProfileInitial) {
                myProfileInitial.hidden = false;
            }

        }

        if (myProfileInitial) {
            myProfileInitial.textContent =
                getInitial(name);
        }


        /* =================================================
           EDIT BUTTON
        ================================================= */

        if (editProfileButton) {

            editProfileButton.style.display =
                isOwnProfile ? "" : "none";
        }


        /* =================================================
           LOAD POSTS
        ================================================= */

        await loadMyProfilePosts(profileUserId);

    } catch (error) {

        console.error("Profile loading error:", error);

        if (myProfilePosts) {

            myProfilePosts.innerHTML = `
                <div class="profile-empty">
                    <div class="profile-empty-icon">⚠️</div>
                    <h3>Unable to load profile</h3>
                    <p>Please try again.</p>
                </div>
            `;
        }
    }
}


/* -----------------------------------------------------
   LOAD MY POSTS
----------------------------------------------------- */
async function loadMyProfilePosts(profileUserId = userId) {

    if (!myProfilePosts) return;

    myProfilePosts.innerHTML = `
        <p class="profile-loading">
            Loading your posts...
        </p>
    `;

    try {

        const response = await fetch("/api/posts", {
            credentials: "include",
            cache: "no-store"
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(
                data.message || "Unable to load posts."
            );
        }

        const posts = (data.posts || []).filter(
    post => String(post.user_id) === String(profileUserId)
);

        if (myProfilePostCount) {
            myProfilePostCount.textContent = posts.length;
        }

        if (posts.length === 0) {

            myProfilePosts.innerHTML = `
                <div class="profile-empty">
                    <div class="profile-empty-icon">📝</div>
                    <h3>No posts yet</h3>
                    <p>Share something with your campus community!</p>
                </div>
            `;

            if (myProfileLikeCount) {
                myProfileLikeCount.textContent = "0";
            }

            return;
        }

        let totalLikes = 0;

        myProfilePosts.innerHTML = posts.map(post => {

            const name = post.full_name || "JIS Student";
            const department = post.department || "JIS Campus";
            const initial = getInitial(name);
            const date = formatPostTime(post.created_at);

            return `
                <article class="profile-post-card">

                    <div class="profile-post-header">

                        <div class="profile-post-avatar">
                            ${
                                post.profile_picture
                                ? `
                                    <img
                                        src="${escapeHTML(post.profile_picture)}"
                                        alt="Profile picture"
                                    >
                                `
                                : `
                                    <span>${escapeHTML(initial)}</span>
                                `
                            }
                        </div>

                        <div class="profile-post-user">
                            <strong>${escapeHTML(name)}</strong>

                            <span>
                                ${escapeHTML(department)}
                                ${date ? " • " + escapeHTML(date) : ""}
                            </span>
                        </div>

                    </div>

                    ${
                        post.content
                        ? `
                            <div class="profile-post-content">
                                ${escapeHTML(post.content)}
                            </div>
                        `
                        : ""
                    }

                    ${
                        post.image_url
                        ? `
                            <img
                                src="${escapeHTML(post.image_url)}"
                                alt="Post image"
                                class="profile-post-image"
                            >
                        `
                        : ""
                    }

                    <div
                        class="profile-post-footer"
                        id="profilePostStats-${post.id}"
                    >
                        <span>♡ Loading likes...</span>
                    </div>

                </article>
            `;

        }).join("");

        for (const post of posts) {

            try {

                const likesResponse =
                    await fetch(`/api/posts/${post.id}/likes`, {
                        credentials: "include",
                        cache: "no-store"
                    });

                const likesData = await likesResponse.json();

                if (likesResponse.ok && likesData.success) {

                    const likes = likesData.likes || [];

                    totalLikes += likes.length;

                    const stats = document.getElementById(
                        `profilePostStats-${post.id}`
                    );

                    if (stats) {
                        stats.innerHTML = `
                            <span>
                                ❤️ ${likes.length}
                                ${likes.length === 1 ? "Like" : "Likes"}
                            </span>
                        `;
                    }
                }

            } catch (error) {
                console.error(
                    "Profile like count error:",
                    error
                );
            }
        }

        if (myProfileLikeCount) {
            myProfileLikeCount.textContent = totalLikes;
        }

    } catch (error) {

        console.error(
            "My profile posts error:",
            error
        );

        myProfilePosts.innerHTML = `
            <div class="profile-empty">
                <div class="profile-empty-icon">⚠️</div>
                <h3>Unable to load posts</h3>
                <p>Please refresh the page and try again.</p>
            </div>
        `;
    }
}


/* -----------------------------------------------------
   EDIT PROFILE
----------------------------------------------------- */

if (editProfileButton) {

    editProfileButton.addEventListener(
        "click",
        () => {

            openProfileModal();

        }
    );
}


/* -----------------------------------------------------
   PROFILE NAVIGATION
----------------------------------------------------- */

document.querySelectorAll(
    'a[href="#profile"]'
).forEach(link => {

    link.addEventListener(
        "click",
        event => {

            event.preventDefault();

            openMyProfile();

        }
    );

});


/* NAVBAR PROFILE BUTTON */

document.getElementById(
    "profileButton"
)?.addEventListener(
    "click",
    event => {

        event.preventDefault();

        openMyProfile();

    }
);})();