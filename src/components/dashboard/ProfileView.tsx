import React, { useEffect, useState } from "react";
import {
    ArrowLeft,
    Camera,
    ChatCircleDots,
    Check,
    GearSix,
    LockSimple,
    Prohibit,
    Trash,
    UserMinus,
    UserPlus,
    X
} from "@phosphor-icons/react";
import { api, computeCompletion, MISSING_FIELD_LABELS } from "../../lib/api";
import type {
    Club,
    PersonSummary,
    Post,
    PublicProfile,
    User,
    UserPreferences
} from "../../lib/types";
import { Avatar, Badge, ImageCropModal, ModalDialog, useToast } from "../ui";

interface ProfileProps {
    user: User;
    profile: PublicProfile | null;
    posts: Post[];
    savedPosts: Post[];
    onBack: () => void;
    onOpenProfile: (userId: number) => void;
    onUserUpdated: (u: User) => void;
    onRefreshProfile: (uid: number) => void;
    onEditProfile: (focusField?: string) => void;
    onOpenSettings: () => void;
    onStartMessage: (userId: number) => void;
    onRespondRequest: (userId: number, action: "accept" | "decline") => Promise<void>;
    onSendRequest: (userId: number) => Promise<void>;
    onRemoveFriend: (userId: number) => Promise<void>;
    onBlockUser: (userId: number) => Promise<void>;
    renderPost: (post: Post) => React.ReactNode;
}

type ProfileTab = "posts" | "photos" | "friends" | "clubs" | "saved";

export function ProfileView({
    user,
    profile,
    posts,
    savedPosts,
    onBack,
    onOpenProfile,
    onUserUpdated,
    onRefreshProfile,
    onEditProfile,
    onOpenSettings,
    onStartMessage,
    onRespondRequest,
    onSendRequest,
    onRemoveFriend,
    onBlockUser,
    renderPost
}: ProfileProps) {
    const { toast } = useToast();
    const [tab, setTab] = useState<ProfileTab>("posts");
    const [photos, setPhotos] = useState<Array<{ post_id: number; image_url: string | null; video_url: string | null; content: string }>>([]);
    const [friends, setFriends] = useState<PersonSummary[]>([]);
    const [clubs, setClubs] = useState<Array<Pick<Club, "id" | "name" | "description" | "member_count">>>([]);
    const [cropState, setCropState] = useState<{ open: boolean; file: File | null; aspect: "square" | "cover" }>({
        open: false,
        file: null,
        aspect: "square"
    });

    useEffect(() => {
        setTab("posts");
    }, [profile?.id]);

    useEffect(() => {
        if (!profile) return;
        const pid = profile.id;
        if (tab === "photos") {
            api<{ items: typeof photos }>(`/api/users/${pid}/media`).then(r => {
                if (r.ok && r.data.success) setPhotos(r.data.items);
            });
        } else if (tab === "friends") {
            api<{ friends: PersonSummary[] }>(`/api/users/${pid}/friends`).then(r => {
                if (r.ok && r.data.success) setFriends(r.data.friends);
            });
        } else if (tab === "clubs") {
            api<{ clubs: typeof clubs }>(`/api/users/${pid}/clubs`).then(r => {
                if (r.ok && r.data.success) setClubs(r.data.clubs);
            });
        }
    }, [tab, profile?.id]);

    if (!profile) {
        return <div className="h-56 rounded-2xl bg-surface border border-rule animate-pulse" />;
    }

    const isOwner = profile.id === user.id;
    const completion = isOwner ? computeCompletion(user) : null;
    const interestChips = (profile.interests || "")
        .split(",")
        .map(s => s.trim())
        .filter(Boolean);

    const handleUploadCropped = async (croppedFile: File) => {
        const aspect = cropState.aspect;
        setCropState({ open: false, file: null, aspect: "square" });
        const fd = new FormData();
        if (aspect === "square") {
            fd.append("profilePicture", croppedFile);
            const res = await api<{ profilePicture: string }>("/api/profile-picture", { method: "POST", body: fd });
            if (res.ok && res.data.success) {
                const meRes = await api<{ user: User }>("/api/me");
                if (meRes.ok && meRes.data.success) onUserUpdated(meRes.data.user);
                onRefreshProfile(user.id);
                toast("Profile photo updated.", "success");
            } else {
                toast(res.data.message || "Could not upload photo.", "error");
            }
        } else {
            fd.append("coverPhoto", croppedFile);
            const res = await api<{ user: User }>("/api/profile-cover", { method: "POST", body: fd });
            if (res.ok && res.data.success && res.data.user) {
                onUserUpdated(res.data.user);
                onRefreshProfile(user.id);
                toast("Cover banner updated.", "success");
            } else {
                toast(res.data.message || "Could not upload cover.", "error");
            }
        }
    };

    const handleRemoveAvatar = async () => {
        const res = await api<{ user: User }>("/api/profile-picture", { method: "DELETE" });
        if (res.ok && res.data.user) {
            onUserUpdated(res.data.user);
            onRefreshProfile(user.id);
            toast("Profile photo removed.", "info");
        }
    };

    const handleRemoveCover = async () => {
        const res = await api<{ user: User }>("/api/profile-cover", { method: "DELETE" });
        if (res.ok && res.data.user) {
            onUserUpdated(res.data.user);
            onRefreshProfile(user.id);
            toast("Cover banner removed.", "info");
        }
    };

    const tabs: Array<{ id: ProfileTab; label: string }> = [
        { id: "posts", label: `Posts (${profile.post_count})` },
        { id: "photos", label: `Photos (${profile.photo_count || 0})` },
        { id: "friends", label: `Friends (${profile.friend_count || 0})` },
        { id: "clubs", label: `Clubs (${profile.club_count})` },
        ...(isOwner ? [{ id: "saved" as const, label: `Saved (${savedPosts.length})` }] : [])
    ];

    return (
        <div className="flex flex-col gap-4">
            {/* Back button for visitor profiles */}
            {!isOwner && (
                <div>
                    <button
                        type="button"
                        onClick={onBack}
                        className="btn-press inline-flex items-center gap-1.5 min-h-[36px] px-3 rounded-xl bg-surface border border-rule text-xs font-semibold text-ink hover:bg-field cursor-pointer"
                    >
                        <ArrowLeft size={14} /> Back
                    </button>
                </div>
            )}

            {/* PROFILE HEADER CARD WITH COVER + AVATAR */}
            <div className="bg-surface rounded-2xl border border-rule shadow-card overflow-hidden">
                {/* Cover Banner */}
                <div className="relative h-36 sm:h-44 bg-gradient-to-r from-cobalt via-[#5B50E6] to-terracotta/85 overflow-hidden">
                    {profile.cover_photo && (
                        <img
                            src={profile.cover_photo}
                            alt={`${profile.full_name || "Student"}'s cover banner`}
                            className="w-full h-full object-cover block"
                        />
                    )}
                    {isOwner && (
                        <div className="absolute top-3 right-3 flex items-center gap-1.5">
                            <label className="btn-press inline-flex items-center gap-1.5 min-h-[34px] px-3 rounded-xl bg-surface/92 backdrop-blur-sm border border-rule text-xs font-semibold text-ink hover:bg-surface cursor-pointer">
                                <Camera size={14} /> {profile.cover_photo ? "Change Cover" : "Add Cover"}
                                <input
                                    type="file"
                                    accept="image/jpeg,image/png,image/webp"
                                    hidden
                                    onChange={e => {
                                        const f = e.target.files?.[0];
                                        e.target.value = "";
                                        if (!f) return;
                                        if (f.size > 4 * 1024 * 1024) {
                                            toast("Cover image must be 4 MiB or smaller.", "error");
                                            return;
                                        }
                                        setCropState({ open: true, file: f, aspect: "cover" });
                                    }}
                                />
                            </label>
                            {profile.cover_photo && (
                                <button
                                    type="button"
                                    aria-label="Remove cover photo"
                                    onClick={handleRemoveCover}
                                    className="btn-press w-[34px] h-[34px] rounded-xl bg-surface/92 text-crimson hover:bg-crimson-soft inline-flex items-center justify-center cursor-pointer"
                                >
                                    <Trash size={14} />
                                </button>
                            )}
                        </div>
                    )}
                </div>

                <div className="px-5 pb-5">
                    <div className="flex flex-wrap items-end justify-between gap-3 -mt-10 relative z-10">
                        <div className="relative">
                            <div className="p-1 rounded-full bg-surface inline-flex">
                                <Avatar
                                    name={profile.full_name}
                                    src={profile.profile_picture}
                                    size="xl"
                                    online={Boolean(profile.is_online)}
                                />
                            </div>
                            {isOwner && (
                                <label
                                    aria-label="Change profile photo"
                                    className="btn-press absolute bottom-1 right-1 w-8 h-8 rounded-full bg-cobalt text-surface border-2 border-surface inline-flex items-center justify-center cursor-pointer shadow-xs"
                                >
                                    <Camera size={14} weight="fill" />
                                    <input
                                        type="file"
                                        accept="image/jpeg,image/png,image/webp"
                                        hidden
                                        onChange={e => {
                                            const f = e.target.files?.[0];
                                            e.target.value = "";
                                            if (!f) return;
                                            if (f.size > 2 * 1024 * 1024) {
                                                toast("Profile photo must be 2 MiB or smaller.", "error");
                                                return;
                                            }
                                            setCropState({ open: true, file: f, aspect: "square" });
                                        }}
                                    />
                                </label>
                            )}
                        </div>

                        {/* Owner vs Visitor Actions */}
                        <div className="flex flex-wrap items-center gap-2 pt-2">
                            {isOwner ? (
                                <>
                                    {profile.profile_picture && (
                                        <button
                                            type="button"
                                            onClick={handleRemoveAvatar}
                                            className="btn-press min-h-[36px] px-3 rounded-xl border border-rule text-xs font-semibold text-ink-2 hover:bg-field cursor-pointer"
                                        >
                                            Remove Photo
                                        </button>
                                    )}
                                    <button
                                        type="button"
                                        onClick={() => onEditProfile()}
                                        className="btn-press min-h-[36px] px-4 rounded-xl bg-cobalt text-xs font-semibold text-surface hover:bg-cobalt-hover cursor-pointer"
                                    >
                                        Edit Profile
                                    </button>
                                    <button
                                        type="button"
                                        onClick={onOpenSettings}
                                        className="btn-press inline-flex items-center gap-1.5 min-h-[36px] px-3 rounded-xl border border-rule-strong bg-surface text-xs font-semibold text-ink hover:bg-field cursor-pointer"
                                    >
                                        <GearSix size={15} /> Settings
                                    </button>
                                </>
                            ) : (
                                <>
                                    {profile.relationship === "none" && (
                                        <button
                                            type="button"
                                            onClick={() => onSendRequest(profile.id)}
                                            className="btn-press inline-flex items-center gap-1.5 min-h-[36px] px-4 rounded-xl bg-cobalt text-xs font-semibold text-surface hover:bg-cobalt-hover cursor-pointer"
                                        >
                                            <UserPlus size={15} /> Add Friend
                                        </button>
                                    )}
                                    {profile.relationship === "outgoing_pending" && (
                                        <button
                                            type="button"
                                            onClick={() => onRemoveFriend(profile.id)}
                                            className="btn-press inline-flex items-center gap-1.5 min-h-[36px] px-3.5 rounded-xl border border-rule-strong bg-field text-xs font-semibold text-ink cursor-pointer"
                                        >
                                            <X size={14} /> Cancel Request
                                        </button>
                                    )}
                                    {profile.relationship === "incoming_pending" && (
                                        <>
                                            <button
                                                type="button"
                                                onClick={() => onRespondRequest(profile.id, "accept")}
                                                className="btn-press inline-flex items-center gap-1.5 min-h-[36px] px-3.5 rounded-xl bg-cobalt text-xs font-semibold text-surface cursor-pointer"
                                            >
                                                <Check size={14} weight="bold" /> Accept
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => onRespondRequest(profile.id, "decline")}
                                                className="btn-press min-h-[36px] px-3 rounded-xl border border-rule-strong bg-surface text-xs font-semibold text-ink cursor-pointer"
                                            >
                                                Decline
                                            </button>
                                        </>
                                    )}
                                    {profile.relationship === "friends" && (
                                        <button
                                            type="button"
                                            onClick={() => onRemoveFriend(profile.id)}
                                            className="btn-press inline-flex items-center gap-1.5 min-h-[36px] px-3.5 rounded-xl border border-rule-strong bg-surface text-xs font-semibold text-ink hover:bg-field cursor-pointer"
                                        >
                                            <UserMinus size={15} /> Unfriend
                                        </button>
                                    )}
                                    {profile.can_message && (
                                        <button
                                            type="button"
                                            onClick={() => onStartMessage(profile.id)}
                                            className="btn-press inline-flex items-center gap-1.5 min-h-[36px] px-3.5 rounded-xl bg-cobalt-soft text-cobalt hover:bg-cobalt hover:text-surface text-xs font-semibold cursor-pointer"
                                        >
                                            <ChatCircleDots size={15} /> Message
                                        </button>
                                    )}
                                    <button
                                        type="button"
                                        onClick={() => onBlockUser(profile.id)}
                                        className="btn-press inline-flex items-center gap-1 min-h-[36px] px-3 rounded-xl border border-crimson/25 bg-crimson-soft text-xs font-semibold text-crimson cursor-pointer"
                                    >
                                        <Prohibit size={14} /> Block
                                    </button>
                                </>
                            )}
                        </div>
                    </div>

                    {/* Name, Handle, Academic Info & Bio */}
                    <div className="mt-3.5">
                        <div className="flex items-center flex-wrap gap-2">
                            <h1 className="text-xl sm:text-2xl font-bold text-ink m-0 tracking-[-0.02em]">
                                {profile.full_name || "JIS Student"}
                            </h1>
                            {profile.handle && (
                                <span className="font-mono text-xs text-ink-muted">@{profile.handle}</span>
                            )}
                            {!isOwner && Boolean(profile.mutual_friend_count && profile.mutual_friend_count > 0) && (
                                <Badge tone="cobalt">{profile.mutual_friend_count} mutual friends</Badge>
                            )}
                        </div>

                        <p className="text-sm text-ink-2 mt-1 mb-0">
                            {[
                                profile.department,
                                profile.course,
                                profile.semester ? `Sem ${profile.semester}` : "",
                                profile.section ? `Sec ${profile.section}` : ""
                            ]
                                .filter(Boolean)
                                .join(" · ") || "JIS University, Agarpara"}
                        </p>

                        {/* Owner-only private identifiers (NEVER exposed to visitors) */}
                        {isOwner && (
                            <p className="font-mono text-xs text-ink-muted mt-1 mb-0">
                                {user.email} · {user.studentId}
                            </p>
                        )}

                        {profile.visibility_restricted ? (
                            <div className="mt-3 inline-flex items-center gap-2 rounded-xl bg-field px-3.5 py-2 text-xs text-ink-2">
                                <LockSimple size={15} className="text-ink-muted" />
                                <span>Full profile details are visible to connected friends.</span>
                            </div>
                        ) : (
                            <>
                                {profile.bio && (
                                    <p className="text-sm text-ink mt-3 mb-0 leading-relaxed max-w-2xl">{profile.bio}</p>
                                )}
                                {interestChips.length > 0 && (
                                    <div className="flex flex-wrap gap-1.5 mt-3">
                                        {interestChips.map(tag => (
                                            <span
                                                key={tag}
                                                className="px-2.5 py-1 rounded-lg bg-field border border-rule text-xs font-medium text-ink-2"
                                            >
                                                {tag}
                                            </span>
                                        ))}
                                    </div>
                                )}
                            </>
                        )}

                        {/* Owner Profile Completion Strip */}
                        {isOwner && completion && completion.percent < 100 && (
                            <div className="mt-4 p-3.5 rounded-xl bg-field/85 border border-rule flex flex-wrap items-center justify-between gap-3">
                                <div className="flex-1 min-w-[200px]">
                                    <div className="flex items-center justify-between text-xs font-semibold mb-1.5">
                                        <span className="text-ink">
                                            Profile completion · Next: {MISSING_FIELD_LABELS[completion.missingFields[0]]}
                                        </span>
                                        <span className="font-mono text-terracotta-text tabular-nums">{completion.percent}%</span>
                                    </div>
                                    <div className="w-full h-2 rounded-full bg-surface overflow-hidden">
                                        <div
                                            className="h-full rounded-full progress-stripe"
                                            style={{ width: `${completion.percent}%` }}
                                        />
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => onEditProfile(completion.missingFields[0])}
                                    className="btn-press min-h-[34px] px-3.5 rounded-lg bg-cobalt text-xs font-semibold text-surface cursor-pointer"
                                >
                                    Complete now
                                </button>
                            </div>
                        )}
                    </div>

                    {/* Profile Sub-Tabs */}
                    <div className="flex items-center gap-1 overflow-x-auto no-scrollbar mt-5 pt-3 border-t border-rule" role="tablist">
                        {tabs.map(t => (
                            <button
                                key={t.id}
                                type="button"
                                role="tab"
                                aria-selected={tab === t.id}
                                onClick={() => setTab(t.id)}
                                className={`btn-press min-h-[36px] px-3.5 rounded-xl text-xs font-semibold whitespace-nowrap cursor-pointer ${
                                    tab === t.id
                                        ? "bg-cobalt-soft text-cobalt"
                                        : "text-ink-2 hover:bg-field hover:text-ink"
                                }`}
                            >
                                {t.label}
                            </button>
                        ))}
                    </div>
                </div>
            </div>

            {/* TAB CONTENT */}
            {tab === "posts" && (
                <div className="flex flex-col gap-4">
                    {posts.length > 0 ? (
                        posts.map(renderPost)
                    ) : (
                        <div className="bg-surface border border-dashed border-rule-strong rounded-2xl p-8 text-center text-sm text-ink-2">
                            No posts shared yet.
                        </div>
                    )}
                </div>
            )}

            {tab === "photos" && (
                <div className="bg-surface border border-rule rounded-2xl p-4 shadow-card">
                    {photos.length > 0 ? (
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                            {photos.map(item => (
                                <div key={item.post_id} className="aspect-square rounded-xl overflow-hidden bg-field border border-rule">
                                    {item.image_url ? (
                                        <img src={item.image_url} alt={item.content || "Campus photo"} className="w-full h-full object-cover" loading="lazy" />
                                    ) : item.video_url ? (
                                        <video src={item.video_url} controls preload="metadata" className="w-full h-full object-cover" />
                                    ) : null}
                                </div>
                            ))}
                        </div>
                    ) : (
                        <p className="text-sm text-ink-2 text-center py-6 m-0">No photos or videos shared yet.</p>
                    )}
                </div>
            )}

            {tab === "friends" && (
                <div className="bg-surface border border-rule rounded-2xl p-4 shadow-card">
                    {friends.length > 0 ? (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            {friends.map(f => (
                                <button
                                    key={f.id}
                                    type="button"
                                    onClick={() => onOpenProfile(f.id)}
                                    className="flex items-center gap-3 text-left p-2.5 rounded-xl bg-field/70 hover:bg-field cursor-pointer"
                                >
                                    <Avatar name={f.full_name} src={f.profile_picture} size="md" online={f.is_online} />
                                    <div className="min-w-0">
                                        <div className="text-sm font-semibold text-ink truncate">{f.full_name || "JIS Student"}</div>
                                        <div className="text-xs text-ink-muted truncate">{f.department || "JIS University"}</div>
                                    </div>
                                </button>
                            ))}
                        </div>
                    ) : (
                        <p className="text-sm text-ink-2 text-center py-6 m-0">No connected friends yet.</p>
                    )}
                </div>
            )}

            {tab === "clubs" && (
                <div className="bg-surface border border-rule rounded-2xl p-4 shadow-card">
                    {clubs.length > 0 ? (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            {clubs.map(c => (
                                <div key={c.id} className="p-3.5 rounded-xl bg-field/70 border border-rule">
                                    <div className="text-sm font-bold text-ink">{c.name}</div>
                                    <div className="text-xs text-ink-2 mt-1 line-clamp-2">{c.description || "Student society"}</div>
                                    <div className="text-[11px] font-mono text-ink-muted mt-2 tabular-nums">{c.member_count} members</div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <p className="text-sm text-ink-2 text-center py-6 m-0">Not a member of any campus clubs yet.</p>
                    )}
                </div>
            )}

            {tab === "saved" && isOwner && (
                <div className="flex flex-col gap-4">
                    {savedPosts.length > 0 ? (
                        savedPosts.map(renderPost)
                    ) : (
                        <div className="bg-surface border border-dashed border-rule-strong rounded-2xl p-8 text-center text-sm text-ink-2">
                            No saved posts yet.
                        </div>
                    )}
                </div>
            )}

            {/* INTERACTIVE CROP MODAL */}
            <ImageCropModal
                open={cropState.open}
                file={cropState.file}
                aspect={cropState.aspect}
                title={cropState.aspect === "square" ? "Adjust Profile Photo" : "Adjust Cover Banner"}
                onCancel={() => setCropState({ open: false, file: null, aspect: "square" })}
                onConfirm={handleUploadCropped}
            />
        </div>
    );
}

/* =====================================================
   PERSISTENT SETTINGS MODAL
===================================================== */

export function SettingsModal({
    open,
    onOpenChange,
    user,
    onSaved
}: {
    open: boolean;
    onOpenChange: (o: boolean) => void;
    user: User;
    onSaved: (u: User) => void;
}) {
    const { toast } = useToast();
    const [prefs, setPrefs] = useState<UserPreferences>(
        user.preferences || {
            visibility: "campus",
            presence: true,
            messages: "campus",
            notifications: true,
            reducedMotion: false
        }
    );
    const [busy, setBusy] = useState(false);

    useEffect(() => {
        if (open && user.preferences) {
            setPrefs(user.preferences);
        }
    }, [open, user.preferences]);

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        setBusy(true);
        const res = await api<{ user: User }>("/api/settings", {
            method: "PATCH",
            body: prefs
        });
        setBusy(false);
        if (!res.ok || !res.data.success || !res.data.user) {
            toast(res.data.message || "Could not save settings.", "error");
            return;
        }
        onSaved(res.data.user);
        onOpenChange(false);
        toast("Preferences saved.", "success");
    };

    return (
        <ModalDialog
            open={open}
            onOpenChange={onOpenChange}
            title="Account & Privacy Settings"
            description="Control who sees your profile details, active availability, messages, and motion preferences."
        >
            <form onSubmit={handleSave} className="flex flex-col gap-4">
                <div>
                    <label htmlFor="prefVisibility" className="block text-xs font-bold text-ink mb-1">
                        Profile visibility
                    </label>
                    <select
                        id="prefVisibility"
                        value={prefs.visibility}
                        onChange={e => setPrefs(p => ({ ...p, visibility: e.target.value as "campus" | "friends" }))}
                        className="w-full min-h-[40px] px-3 rounded-xl border border-rule-strong bg-surface text-sm"
                    >
                        <option value="campus">All approved JIS Campus students</option>
                        <option value="friends">Connected friends only</option>
                    </select>
                </div>

                <div>
                    <label htmlFor="prefMessages" className="block text-xs font-bold text-ink mb-1">
                        Who can start a message or add me to groups
                    </label>
                    <select
                        id="prefMessages"
                        value={prefs.messages}
                        onChange={e => setPrefs(p => ({ ...p, messages: e.target.value as "campus" | "friends" }))}
                        className="w-full min-h-[40px] px-3 rounded-xl border border-rule-strong bg-surface text-sm"
                    >
                        <option value="campus">Any approved JIS Campus student</option>
                        <option value="friends">Connected friends only</option>
                    </select>
                </div>

                <label className="flex items-start gap-3 p-3 rounded-xl bg-field cursor-pointer">
                    <input
                        type="checkbox"
                        checked={prefs.presence}
                        onChange={e => setPrefs(p => ({ ...p, presence: e.target.checked }))}
                        className="mt-0.5 w-4 h-4 accent-cobalt"
                    />
                    <span className="text-xs text-ink">
                        <strong className="block text-sm">Show active availability dot</strong>
                        Displays a mint dot beside your avatar only while your session is active.
                    </span>
                </label>

                <label className="flex items-start gap-3 p-3 rounded-xl bg-field cursor-pointer">
                    <input
                        type="checkbox"
                        checked={prefs.notifications}
                        onChange={e => setPrefs(p => ({ ...p, notifications: e.target.checked }))}
                        className="mt-0.5 w-4 h-4 accent-cobalt"
                    />
                    <span className="text-xs text-ink">
                        <strong className="block text-sm">Social notifications</strong>
                        Receive alerts for friend requests, likes, and comments.
                    </span>
                </label>

                <label className="flex items-start gap-3 p-3 rounded-xl bg-field cursor-pointer">
                    <input
                        type="checkbox"
                        checked={prefs.reducedMotion}
                        onChange={e => setPrefs(p => ({ ...p, reducedMotion: e.target.checked }))}
                        className="mt-0.5 w-4 h-4 accent-cobalt"
                    />
                    <span className="text-xs text-ink">
                        <strong className="block text-sm">Reduce interface motion</strong>
                        Minimizes non-essential transitions across JIS Campus.
                    </span>
                </label>

                <div className="flex justify-end gap-2 pt-2 border-t border-rule">
                    <button
                        type="button"
                        onClick={() => onOpenChange(false)}
                        className="btn-press min-h-[38px] px-4 rounded-xl border border-rule-strong text-xs font-semibold text-ink cursor-pointer"
                    >
                        Cancel
                    </button>
                    <button
                        type="submit"
                        disabled={busy}
                        className="btn-press min-h-[38px] px-5 rounded-xl bg-cobalt text-xs font-semibold text-surface hover:bg-cobalt-hover cursor-pointer"
                    >
                        {busy ? "Saving..." : "Save Settings"}
                    </button>
                </div>
            </form>
        </ModalDialog>
    );
}
