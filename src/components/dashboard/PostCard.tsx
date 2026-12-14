import React, { useState } from "react";
import {
    BookmarkSimple,
    ChatCircle,
    DotsThree,
    DownloadSimple,
    FileText,
    Heart,
    LinkSimple,
    PaperPlaneTilt,
    PencilSimple,
    Trash
} from "@phosphor-icons/react";
import { api, formatFileSize, formatRelativeTime } from "../../lib/api";
import type { Liker, Post, PostComment, User } from "../../lib/types";
import { Avatar, Badge, useToast } from "../ui";

interface Props {
    post: Post;
    user: User;
    highlighted?: boolean;
    onOpenProfile: (userId: number) => void;
    onPatchPost: (postId: number, patch: Partial<Post>) => void;
    onDeletePost: (postId: number) => void;
    onOpenLikers: (likes: Liker[]) => void;
    onAskConfirm: (opts: { title: string; message: string; confirmLabel: string; danger: boolean; onConfirm: () => void }) => void;
}

export function PostCard({
    post,
    user,
    highlighted = false,
    onOpenProfile,
    onPatchPost,
    onDeletePost,
    onOpenLikers,
    onAskConfirm
}: Props) {
    const { toast } = useToast();
    const isOwner = post.user_id === user.id;

    const [menuOpen, setMenuOpen] = useState(false);
    const [editing, setEditing] = useState(false);
    const [editText, setEditText] = useState(post.content);
    const [editSubject, setEditSubject] = useState(post.study_subject || "");
    const [savingEdit, setSavingEdit] = useState(false);

    const [likeBusy, setLikeBusy] = useState(false);
    const [saveBusy, setSaveBusy] = useState(false);
    const [commentsOpen, setCommentsOpen] = useState(false);
    const [comments, setComments] = useState<PostComment[]>([]);
    const [commentDraft, setCommentDraft] = useState("");
    const [commentBusy, setCommentBusy] = useState(false);

    const metaParts = [
        formatRelativeTime(post.created_at),
        post.department,
        post.edited_at ? "Edited" : ""
    ].filter(Boolean);

    const handleLike = async () => {
        if (likeBusy) return;
        setLikeBusy(true);
        const prevLiked = post.liked_by_me;
        const prevCount = post.like_count;
        // Optimistic update with rollback on error
        onPatchPost(post.id, {
            liked_by_me: !prevLiked,
            like_count: Math.max(0, prevCount + (prevLiked ? -1 : 1))
        });
        const res = await api<{ liked: boolean; count: number }>(`/api/posts/${post.id}/like`, { method: "POST" });
        setLikeBusy(false);
        if (res.ok && res.data.success) {
            onPatchPost(post.id, { liked_by_me: res.data.liked, like_count: res.data.count });
        } else {
            onPatchPost(post.id, { liked_by_me: prevLiked, like_count: prevCount });
            toast("Could not update like.", "error");
        }
    };

    const handleSave = async () => {
        if (saveBusy) return;
        setSaveBusy(true);
        const prevSaved = post.saved_by_me;
        onPatchPost(post.id, { saved_by_me: !prevSaved });
        const res = await api<{ saved: boolean }>(`/api/posts/${post.id}/save`, { method: "POST" });
        setSaveBusy(false);
        if (res.ok && res.data.success) {
            onPatchPost(post.id, { saved_by_me: res.data.saved });
            toast(res.data.saved ? "Saved to bookmarks." : "Removed from saved posts.", "success");
        } else {
            onPatchPost(post.id, { saved_by_me: prevSaved });
            toast("Could not update bookmark.", "error");
        }
    };

    const handleShare = async () => {
        const shareUrl = `${window.location.origin}/campus.html#post-${post.id}`;
        let shared = false;
        if (navigator.share) {
            try {
                await navigator.share({ title: "JIS Campus", url: shareUrl });
                shared = true;
            } catch {
                // fallback to clipboard
            }
        }
        if (!shared) {
            try {
                await navigator.clipboard.writeText(shareUrl);
                toast("Post link copied to clipboard.", "success");
                shared = true;
            } catch {
                toast(shareUrl, "info");
            }
        }
        if (shared) {
            const res = await api<{ share_count: number }>(`/api/posts/${post.id}/share`, { method: "POST" });
            if (res.ok && res.data.success) {
                onPatchPost(post.id, { share_count: res.data.share_count });
            }
        }
    };

    const handleToggleComments = async () => {
        const next = !commentsOpen;
        setCommentsOpen(next);
        if (next) {
            const res = await api<{ comments: PostComment[] }>(`/api/posts/${post.id}/comments`);
            if (res.ok && res.data.success) setComments(res.data.comments);
        }
    };

    const handleAddComment = async (e: React.FormEvent) => {
        e.preventDefault();
        const content = commentDraft.trim();
        if (!content || commentBusy) return;
        setCommentBusy(true);
        const res = await api<{ comment: PostComment; count: number }>(`/api/posts/${post.id}/comments`, {
            method: "POST",
            body: { content }
        });
        setCommentBusy(false);
        if (res.ok && res.data.success) {
            setCommentDraft("");
            setComments(prev => [...prev, res.data.comment]);
            onPatchPost(post.id, { comment_count: res.data.count });
        } else {
            toast(res.data.message || "Could not post comment.", "error");
        }
    };

    const handleSaveEdit = async (e: React.FormEvent) => {
        e.preventDefault();
        setSavingEdit(true);
        const res = await api<{ post: Post }>(`/api/posts/${post.id}`, {
            method: "PATCH",
            body: { content: editText, studySubject: editSubject }
        });
        setSavingEdit(false);
        if (!res.ok || !res.data.success) {
            toast(res.data.message || "Could not save edits.", "error");
            return;
        }
        onPatchPost(post.id, res.data.post);
        setEditing(false);
        toast("Post updated.", "success");
    };

    return (
        <article
            id={`post-${post.id}`}
            className={`bg-surface rounded-2xl border p-5 shadow-card transition-colors ${
                highlighted ? "border-cobalt ring-2 ring-cobalt/20" : "border-rule"
            }`}
        >
            {/* Author Row + Overflow Menu */}
            <div className="flex items-start justify-between gap-3">
                <button
                    type="button"
                    onClick={() => onOpenProfile(post.user_id)}
                    className="flex items-center gap-3 text-left bg-transparent border-0 p-0 cursor-pointer min-w-0 group"
                >
                    <Avatar name={post.full_name} src={post.profile_picture} size="md" />
                    <div className="min-w-0">
                        <div className="flex items-center flex-wrap gap-2">
                            <span className="font-bold text-[0.92rem] text-ink group-hover:text-cobalt transition-colors leading-tight">
                                {post.full_name || "JIS Student"}
                            </span>
                            {post.post_type === "announcement" && <Badge tone="terracotta">Student notice</Badge>}
                            {post.post_type === "study" && <Badge tone="cobalt">Case Study</Badge>}
                        </div>
                        <p className="text-xs text-ink-muted m-0 mt-0.5 truncate">{metaParts.join(" · ")}</p>
                    </div>
                </button>

                <div className="relative shrink-0">
                    <button
                        type="button"
                        aria-label="Post options"
                        aria-expanded={menuOpen}
                        onClick={() => setMenuOpen(o => !o)}
                        className="btn-press inline-flex items-center justify-center w-8 h-8 rounded-xl text-ink-muted hover:bg-field hover:text-ink cursor-pointer"
                    >
                        <DotsThree size={20} weight="bold" />
                    </button>
                    {menuOpen && (
                        <div className="absolute right-0 top-[calc(100%+4px)] z-30 w-44 bg-surface border border-rule rounded-xl shadow-popover p-1.5">
                            <button
                                type="button"
                                onClick={() => { setMenuOpen(false); handleSave(); }}
                                className="flex items-center gap-2 w-full px-3 py-2 rounded-lg text-xs font-semibold text-ink hover:bg-field text-left cursor-pointer"
                            >
                                <BookmarkSimple size={15} /> {post.saved_by_me ? "Unsave post" : "Save post"}
                            </button>
                            <button
                                type="button"
                                onClick={() => { setMenuOpen(false); handleShare(); }}
                                className="flex items-center gap-2 w-full px-3 py-2 rounded-lg text-xs font-semibold text-ink hover:bg-field text-left cursor-pointer"
                            >
                                <LinkSimple size={15} /> Copy link
                            </button>
                            {isOwner && (
                                <>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setMenuOpen(false);
                                            setEditText(post.content);
                                            setEditSubject(post.study_subject || "");
                                            setEditing(true);
                                        }}
                                        className="flex items-center gap-2 w-full px-3 py-2 rounded-lg text-xs font-semibold text-ink hover:bg-field text-left cursor-pointer"
                                    >
                                        <PencilSimple size={15} /> Edit post
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setMenuOpen(false);
                                            onAskConfirm({
                                                title: "Delete post?",
                                                message: "This post and its comments will be permanently removed.",
                                                confirmLabel: "Delete Post",
                                                danger: true,
                                                onConfirm: async () => {
                                                    const res = await api(`/api/posts/${post.id}`, { method: "DELETE" });
                                                    if (res.ok) {
                                                        onDeletePost(post.id);
                                                        toast("Post deleted.", "success");
                                                    }
                                                }
                                            });
                                        }}
                                        className="flex items-center gap-2 w-full px-3 py-2 rounded-lg text-xs font-semibold text-crimson hover:bg-crimson-soft text-left cursor-pointer"
                                    >
                                        <Trash size={15} /> Delete post
                                    </button>
                                </>
                            )}
                        </div>
                    )}
                </div>
            </div>

            {/* Inline Edit Form or Post Content */}
            {editing ? (
                <form onSubmit={handleSaveEdit} className="mt-3.5 flex flex-col gap-2.5">
                    {post.post_type === "study" && (
                        <input
                            value={editSubject}
                            onChange={e => setEditSubject(e.target.value)}
                            maxLength={120}
                            placeholder="Subject / Course Code"
                            className="w-full min-h-[38px] px-3 rounded-xl border border-rule-strong bg-surface text-xs text-ink"
                        />
                    )}
                    <textarea
                        value={editText}
                        onChange={e => setEditText(e.target.value)}
                        rows={3}
                        maxLength={1000}
                        className="w-full p-3 rounded-xl border border-rule-strong bg-surface text-sm text-ink resize-y"
                    />
                    <div className="flex justify-end gap-2">
                        <button
                            type="button"
                            onClick={() => setEditing(false)}
                            className="btn-press min-h-[34px] px-3 rounded-lg border border-rule text-xs font-semibold text-ink-2 cursor-pointer"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={savingEdit}
                            className="btn-press min-h-[34px] px-3.5 rounded-lg bg-cobalt text-xs font-semibold text-surface cursor-pointer"
                        >
                            {savingEdit ? "Saving..." : "Save changes"}
                        </button>
                    </div>
                </form>
            ) : (
                <>
                    {post.study_subject && (
                        <p className="text-xs font-semibold text-cobalt mt-3 mb-0">{post.study_subject}</p>
                    )}
                    {post.content && (
                        <p className="text-[0.94rem] text-ink leading-[1.6] mt-3 mb-0 whitespace-pre-wrap break-words">
                            {post.content}
                        </p>
                    )}
                </>
            )}

            {/* Attached Image */}
            {post.image_url && (
                <div className="mt-3.5 rounded-xl overflow-hidden border border-rule bg-field">
                    <img
                        src={post.image_url}
                        alt={`Attachment shared by ${post.full_name || "JIS student"}`}
                        className="w-full max-h-[440px] object-cover block"
                        loading="lazy"
                    />
                </div>
            )}

            {/* Attached Video (no autoplay with sound) */}
            {post.video_url && (
                <div className="mt-3.5 rounded-xl overflow-hidden border border-rule bg-ink">
                    <video
                        src={post.video_url}
                        controls
                        preload="metadata"
                        playsInline
                        className="w-full max-h-[440px] block"
                    />
                </div>
            )}

            {/* Attached Study File */}
            {post.attachment_url && (
                <div className="mt-3.5 rounded-xl border border-rule bg-field/80 px-4 py-3 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                        <span className="w-10 h-10 rounded-xl bg-cobalt-soft text-cobalt inline-flex items-center justify-center shrink-0">
                            <FileText size={20} />
                        </span>
                        <div className="min-w-0">
                            <div className="text-sm font-semibold text-ink truncate">
                                {post.attachment_name || "Study attachment"}
                            </div>
                            <div className="text-xs text-ink-muted">
                                {formatFileSize(post.attachment_size)}
                            </div>
                        </div>
                    </div>
                    <a
                        href={post.attachment_url}
                        download={post.attachment_name || true}
                        className="btn-press inline-flex items-center gap-1.5 min-h-[34px] px-3 rounded-lg bg-surface border border-rule-strong text-xs font-semibold text-ink no-underline hover:bg-paper-warm shrink-0"
                    >
                        <DownloadSimple size={15} /> Download
                    </a>
                </div>
            )}

            {/* Counts Summary Row (matches reference layout) */}
            <div className="mt-3.5 pt-1 flex items-center justify-between text-xs text-ink-muted">
                <div className="flex items-center gap-2">
                    <button
                        type="button"
                        onClick={async () => {
                            const res = await api<{ likes: Liker[] }>(`/api/posts/${post.id}/likes`);
                            if (res.ok && res.data.success) onOpenLikers(res.data.likes);
                        }}
                        className="inline-flex items-center gap-1.5 bg-transparent border-0 p-0 text-xs font-medium text-ink-2 hover:underline cursor-pointer tabular-nums"
                    >
                        {post.like_count > 0 && (
                            <span className="inline-flex items-center justify-center w-4 h-4 rounded-full bg-crimson/15 text-crimson">
                                <Heart size={10} weight="fill" />
                            </span>
                        )}
                        <span>{post.like_count} {post.like_count === 1 ? "Like" : "Likes"}</span>
                    </button>
                    <span aria-hidden="true" className="text-rule-strong">·</span>
                    <button
                        type="button"
                        onClick={handleToggleComments}
                        className="bg-transparent border-0 p-0 text-xs font-medium text-ink-2 hover:underline cursor-pointer tabular-nums"
                    >
                        {post.comment_count} {post.comment_count === 1 ? "Comment" : "Comments"}
                    </button>
                </div>

                {Boolean(post.share_count && post.share_count > 0) && (
                    <span className="text-xs text-ink-muted tabular-nums">
                        {post.share_count} {post.share_count === 1 ? "Share" : "Shares"}
                    </span>
                )}
            </div>

            {/* Fine Divider + Reference Action Icons (Like, Comment, Share left; Bookmark right) */}
            <div className="mt-2.5 pt-2.5 border-t border-rule flex items-center justify-between gap-2">
                <div className="flex items-center gap-1">
                    <button
                        type="button"
                        aria-pressed={post.liked_by_me}
                        aria-label={post.liked_by_me ? "Unlike post" : "Like post"}
                        onClick={handleLike}
                        className={`btn-press inline-flex items-center gap-1.5 min-h-[36px] px-2.5 rounded-xl text-xs font-semibold cursor-pointer ${
                            post.liked_by_me
                                ? "text-crimson bg-crimson-soft/75"
                                : "text-ink-2 hover:bg-field"
                        }`}
                    >
                        <Heart
                            size={19}
                            weight={post.liked_by_me ? "fill" : "regular"}
                            className={post.liked_by_me ? "pop-in" : ""}
                        />
                        <span className="hidden sm:inline">{post.liked_by_me ? "Liked" : "Like"}</span>
                    </button>

                    <button
                        type="button"
                        aria-expanded={commentsOpen}
                        aria-label="Toggle comments"
                        onClick={handleToggleComments}
                        className="btn-press inline-flex items-center gap-1.5 min-h-[36px] px-2.5 rounded-xl text-xs font-semibold text-ink-2 hover:bg-field cursor-pointer"
                    >
                        <ChatCircle size={19} />
                        <span className="hidden sm:inline">Comment</span>
                    </button>

                    <button
                        type="button"
                        aria-label="Share post"
                        onClick={handleShare}
                        className="btn-press inline-flex items-center gap-1.5 min-h-[36px] px-2.5 rounded-xl text-xs font-semibold text-ink-2 hover:bg-field cursor-pointer"
                    >
                        <PaperPlaneTilt size={18} />
                        <span className="hidden sm:inline">Share</span>
                    </button>
                </div>

                <button
                    type="button"
                    aria-pressed={post.saved_by_me}
                    aria-label={post.saved_by_me ? "Remove bookmark" : "Bookmark post"}
                    onClick={handleSave}
                    className={`btn-press inline-flex items-center justify-center w-9 h-9 rounded-xl cursor-pointer ${
                        post.saved_by_me
                            ? "text-cobalt bg-cobalt-soft"
                            : "text-ink-2 hover:bg-field"
                    }`}
                >
                    <BookmarkSimple
                        size={19}
                        weight={post.saved_by_me ? "fill" : "regular"}
                        className={post.saved_by_me ? "pop-in" : ""}
                    />
                </button>
            </div>

            {/* Expandable Comments Thread */}
            {commentsOpen && (
                <div className="mt-3 pt-3 border-t border-rule flex flex-col gap-3">
                    {comments.length > 0 ? (
                        comments.map(c => {
                            const canDel = c.user_id === user.id || user.isAdmin;
                            return (
                                <div key={c.id} className="flex items-start gap-2.5">
                                    <button
                                        type="button"
                                        onClick={() => onOpenProfile(c.user_id)}
                                        className="bg-transparent border-0 p-0 cursor-pointer shrink-0"
                                    >
                                        <Avatar name={c.full_name} src={c.profile_picture} size="xs" />
                                    </button>
                                    <div className="flex-1 min-w-0 bg-field/85 rounded-xl px-3.5 py-2.5">
                                        <div className="flex items-center justify-between gap-2 text-xs">
                                            <button
                                                type="button"
                                                onClick={() => onOpenProfile(c.user_id)}
                                                className="font-semibold text-ink hover:text-cobalt bg-transparent border-0 p-0 cursor-pointer"
                                            >
                                                {c.full_name || "Student"}
                                            </button>
                                            <div className="flex items-center gap-2">
                                                <span className="text-ink-muted">{formatRelativeTime(c.created_at)}</span>
                                                {canDel && (
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            onAskConfirm({
                                                                title: "Delete comment?",
                                                                message: "This comment will be permanently removed.",
                                                                confirmLabel: "Delete",
                                                                danger: true,
                                                                onConfirm: async () => {
                                                                    const res = await api(`/api/comments/${c.id}`, { method: "DELETE" });
                                                                    if (res.ok) {
                                                                        setComments(prev => prev.filter(x => x.id !== c.id));
                                                                        onPatchPost(post.id, {
                                                                            comment_count: Math.max(0, post.comment_count - 1)
                                                                        });
                                                                    }
                                                                }
                                                            })
                                                        }
                                                        className="text-crimson font-semibold bg-transparent border-0 p-0 cursor-pointer"
                                                    >
                                                        Delete
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                        <p className="text-sm text-ink mt-1 mb-0 break-words">{c.content}</p>
                                    </div>
                                </div>
                            );
                        })
                    ) : (
                        <p className="text-xs text-ink-muted m-0">No comments yet. Start the discussion.</p>
                    )}

                    <form onSubmit={handleAddComment} className="flex gap-2">
                        <label htmlFor={`comment-${post.id}`} className="sr-only">Write a comment</label>
                        <input
                            id={`comment-${post.id}`}
                            value={commentDraft}
                            onChange={e => setCommentDraft(e.target.value)}
                            placeholder="Write a comment..."
                            maxLength={1000}
                            required
                            className="flex-1 min-h-[38px] px-3.5 rounded-xl border border-rule bg-field text-sm text-ink placeholder:text-ink-muted focus:bg-surface"
                        />
                        <button
                            type="submit"
                            disabled={commentBusy}
                            className="btn-press min-h-[38px] px-4 rounded-xl bg-cobalt text-xs font-semibold text-surface hover:bg-cobalt-hover cursor-pointer"
                        >
                            Reply
                        </button>
                    </form>
                </div>
            )}
        </article>
    );
}
