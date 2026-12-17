import React, { useCallback, useEffect, useRef, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { AnimatePresence, motion } from "motion/react";
import { ChevronLeft, ChevronRight, Eye, Image as ImageIcon, Pause, Play, Plus, Trash2, X } from "lucide-react";
import { apiJson, formatRelativeTime, prefersReducedMotion } from "../../lib/api";
import type { StoryGroup, User } from "../../lib/types";
import { Avatar, ModalDialog, useToast } from "../ui";

interface Props {
    user: User;
    groups: StoryGroup[];
    onRefresh: () => void;
    onOpenProfile: (userId: number) => void;
}

interface FloatingReaction {
    id: number;
    emoji: string;
    xOffset: number;
}

const QUICK_REACTIONS = ["🔥", "❤️", "⚡", "👏"] as const;

export function StoriesStrip({ user, groups, onRefresh, onOpenProfile }: Props) {
    const { toast } = useToast();
    const stripRef = useRef<HTMLDivElement | null>(null);
    const [createOpen, setCreateOpen] = useState(false);
    const [file, setFile] = useState<File | null>(null);
    const [preview, setPreview] = useState<string | null>(null);
    const [caption, setCaption] = useState("");
    const [uploading, setUploading] = useState(false);
    const [err, setErr] = useState<string | null>(null);

    const [viewerGroupIdx, setViewerGroupIdx] = useState<number | null>(null);
    const [viewerItemIdx, setViewerItemIdx] = useState(0);
    const [paused, setPaused] = useState(false);
    const [progress, setProgress] = useState(0);
    const [bursts, setBursts] = useState<FloatingReaction[]>([]);
    const touchStartX = useRef<number | null>(null);

    const activeGroup = viewerGroupIdx !== null ? groups[viewerGroupIdx] : null;
    const activeStory = activeGroup ? activeGroup.stories[viewerItemIdx] : null;

    const advanceStory = useCallback((dir: 1 | -1) => {
        if (viewerGroupIdx === null || !activeGroup) return;
        if (dir === 1) {
            if (viewerItemIdx + 1 < activeGroup.stories.length) {
                setViewerItemIdx(viewerItemIdx + 1);
            } else if (viewerGroupIdx + 1 < groups.length) {
                setViewerGroupIdx(viewerGroupIdx + 1);
                setViewerItemIdx(0);
            } else {
                setViewerGroupIdx(null);
            }
        } else {
            if (viewerItemIdx > 0) {
                setViewerItemIdx(viewerItemIdx - 1);
            } else if (viewerGroupIdx > 0) {
                const prevGroup = groups[viewerGroupIdx - 1];
                setViewerGroupIdx(viewerGroupIdx - 1);
                setViewerItemIdx(Math.max(0, prevGroup.stories.length - 1));
            }
        }
    }, [viewerGroupIdx, viewerItemIdx, activeGroup, groups]);

    useEffect(() => {
        if (!activeStory) return;
        setProgress(0);
        if (!activeStory.seen_by_me) {
            apiJson(`/api/stories/${activeStory.id}/view`, { method: "POST" }).then(() => {
                onRefresh();
            }).catch(() => {});
        }
    }, [activeStory?.id]);

    useEffect(() => {
        if (!activeStory || paused || activeStory.media_type === "video") return;
        const duration = prefersReducedMotion() ? 9000 : 5200;
        const stepMs = 50;
        const timer = window.setInterval(() => {
            setProgress(prev => {
                const next = prev + (stepMs / duration) * 100;
                if (next >= 100) {
                    advanceStory(1);
                    return 0;
                }
                return next;
            });
        }, stepMs);
        return () => window.clearInterval(timer);
    }, [activeStory?.id, paused, advanceStory]);

    useEffect(() => {
        if (!activeStory) return;
        const onKey = (e: KeyboardEvent) => {
            if (e.key === "ArrowRight") {
                e.preventDefault();
                advanceStory(1);
            } else if (e.key === "ArrowLeft") {
                e.preventDefault();
                advanceStory(-1);
            } else if (e.key === " " || e.code === "Space") {
                e.preventDefault();
                setPaused(p => !p);
            }
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [activeStory, advanceStory]);

    const handleFileSelect = (nextFile: File | null) => {
        setErr(null);
        setFile(nextFile);
        if (preview) URL.revokeObjectURL(preview);
        setPreview(nextFile ? URL.createObjectURL(nextFile) : null);
    };

    const handleCreateStory = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!file) {
            setErr("Choose an image or short video.");
            return;
        }
        setUploading(true);
        setErr(null);
        try {
            const fd = new FormData();
            fd.append("storyMedia", file);
            if (caption.trim()) fd.append("caption", caption.trim());
            await apiJson("/api/stories", { method: "POST", body: fd });
            toast("Story shared for 24 hours!", "success");
            setCreateOpen(false);
            setFile(null);
            if (preview) URL.revokeObjectURL(preview);
            setPreview(null);
            setCaption("");
            onRefresh();
        } catch (error) {
            setErr((error as Error).message || "Could not share story.");
        } finally {
            setUploading(false);
        }
    };

    const handleDeleteStory = async (storyId: number) => {
        try {
            await apiJson(`/api/stories/${storyId}`, { method: "DELETE" });
            toast("Story deleted.", "info");
            setViewerGroupIdx(null);
            onRefresh();
        } catch (error) {
            toast((error as Error).message || "Could not delete story.", "error");
        }
    };

    const triggerReaction = (emoji: string) => {
        const id = Date.now() + Math.random();
        const xOffset = Math.round((Math.random() - 0.5) * 44);
        setBursts(prev => [...prev.slice(-6), { id, emoji, xOffset }]);
        window.setTimeout(() => {
            setBursts(prev => prev.filter(b => b.id !== id));
        }, 900);
        toast(`Reacted ${emoji} to ${(activeGroup?.full_name || "student").split(" ")[0]}'s story`, "info");
    };

    const canGoPrev = viewerGroupIdx !== null && (viewerItemIdx > 0 || viewerGroupIdx > 0);
    const canGoNext = viewerGroupIdx !== null && activeGroup !== null && (viewerItemIdx + 1 < activeGroup.stories.length || viewerGroupIdx + 1 < groups.length);

    return (
        <>
            {groups.length === 0 ? (
                /* Sleek Vibrant 1-row Story Invite Bar when no active stories exist */
                <div className="jis-card jis-card-interactive rounded-2xl px-4 py-3 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                        <span className="story-ring-unseen p-[2px] rounded-full shrink-0">
                            <span className="block rounded-full bg-[var(--bg-surface)] p-[1.5px]">
                                <Avatar src={user.profilePicture} name={user.fullName} size="sm" />
                            </span>
                        </span>
                        <div className="min-w-0">
                            <div className="flex items-center gap-2">
                                <p className="font-display text-[14px] font-bold text-[var(--ink-primary)] m-0 truncate">
                                    Campus Stories
                                </p>
                                <span className="px-1.5 py-0.5 rounded-md bg-[var(--college-lime)] text-[var(--college-lime-ink)] font-mono text-[10px] font-semibold uppercase tracking-wider">
                                    24h
                                </span>
                            </div>
                            <p className="text-[12px] text-[var(--ink-muted)] m-0 truncate">
                                Drop a campus snap, fest clip, or lab moment
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={() => setCreateOpen(true)}
                        className="btn-press shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--accent-primary)] text-white text-xs font-semibold hover:bg-[var(--accent-hover)] cursor-pointer shadow-xs"
                    >
                        <Plus size={14} strokeWidth={2.4} />
                        Add Story
                    </button>
                </div>
            ) : (
                <div className="jis-card rounded-2xl p-3">
                    <div
                        ref={stripRef}
                        className="flex items-center gap-3 overflow-x-auto no-scrollbar py-0.5"
                    >
                        <motion.button
                            type="button"
                            whileHover={{ y: -2 }}
                            whileTap={{ scale: 0.97 }}
                            onClick={() => setCreateOpen(true)}
                            className="shrink-0 w-[104px] h-[146px] rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-subtle)]/65 hover:bg-[var(--bg-subtle)] flex flex-col items-center justify-center gap-2.5 text-center p-2.5 cursor-pointer transition-colors"
                        >
                            <span className="story-ring-unseen w-10 h-10 rounded-full flex items-center justify-center text-white shadow-sm">
                                <Plus size={18} strokeWidth={2.4} />
                            </span>
                            <div>
                                <span className="block text-[12px] font-bold text-[var(--ink-primary)] leading-tight">
                                    Add Story
                                </span>
                                <span className="block text-[10px] text-[var(--ink-muted)] mt-0.5">
                                    24h snap
                                </span>
                            </div>
                        </motion.button>

                        {groups.map((group, idx) => {
                            const latest = group.stories[group.stories.length - 1];
                            return (
                                <motion.button
                                    key={group.user_id}
                                    type="button"
                                    whileHover={{ y: -3 }}
                                    whileTap={{ scale: 0.97 }}
                                    onClick={() => {
                                        setViewerGroupIdx(idx);
                                        setViewerItemIdx(0);
                                        setPaused(false);
                                    }}
                                    className="group relative shrink-0 w-[104px] h-[146px] rounded-2xl overflow-hidden bg-[var(--bg-subtle)] border border-[var(--border-subtle)] cursor-pointer text-left shadow-xs"
                                >
                                    {latest?.media_type === "video" ? (
                                        <video
                                            src={latest.media_url}
                                            muted
                                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                        />
                                    ) : (
                                        <img
                                            src={latest?.media_url}
                                            alt={group.full_name || "Story"}
                                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                        />
                                    )}
                                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-black/20" />

                                    {/* Vibrant Unseen Story Ring */}
                                    <span
                                        className={`absolute top-2.5 left-2.5 rounded-full p-[2px] ${
                                            group.has_unseen ? "story-ring-unseen" : "bg-white/45"
                                        }`}
                                    >
                                        <span className="block rounded-full bg-zinc-950 p-[1.5px]">
                                            <Avatar src={group.profile_picture} name={group.full_name} size="xs" />
                                        </span>
                                    </span>

                                    {group.has_unseen && (
                                        <span className="absolute top-2.5 right-2.5 px-1.5 py-0.5 rounded-md bg-[var(--college-lime)] text-[var(--college-lime-ink)] font-mono text-[9px] font-bold uppercase tracking-wider">
                                            New
                                        </span>
                                    )}

                                    <div className="absolute bottom-2 left-2 right-2">
                                        <span className="block text-[11.5px] font-semibold text-white truncate drop-shadow-xs">
                                            {group.user_id === user.id ? "Your Story" : (group.full_name || "Student").split(" ")[0]}
                                        </span>
                                        <span className="block text-[10px] text-white/75 truncate">
                                            {latest ? formatRelativeTime(latest.created_at) : ""}
                                        </span>
                                    </div>
                                </motion.button>
                            );
                        })}
                    </div>
                </div>
            )}

            {/* Create Story Modal */}
            <ModalDialog
                open={createOpen}
                onOpenChange={setCreateOpen}
                title="Share a Campus Story"
                description="Visible to JIS Campus students for 24 hours."
                maxWidth="max-w-[460px]"
            >
                <form onSubmit={handleCreateStory} className="space-y-4">
                    <label className="block rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-subtle)]/55 p-6 text-center cursor-pointer hover:bg-[var(--bg-subtle)] transition-colors">
                        {preview ? (
                            file?.type.startsWith("video/") ? (
                                <video src={preview} controls className="max-h-[260px] mx-auto rounded-xl" />
                            ) : (
                                <img src={preview} alt="Story preview" className="max-h-[260px] mx-auto rounded-xl object-contain" />
                            )
                        ) : (
                            <div className="space-y-2">
                                <span className="story-ring-unseen w-12 h-12 rounded-2xl mx-auto flex items-center justify-center text-white">
                                    <ImageIcon size={22} />
                                </span>
                                <p className="text-sm font-semibold text-[var(--ink-primary)] m-0">Click to select a photo or video</p>
                                <p className="text-xs text-[var(--ink-muted)] m-0">JPG, PNG, WebP or MP4 · Expires in 24 hours</p>
                            </div>
                        )}
                        <input
                            type="file"
                            accept="image/*,video/*"
                            className="hidden"
                            onChange={e => handleFileSelect(e.target.files?.[0] || null)}
                        />
                    </label>

                    <input
                        type="text"
                        value={caption}
                        onChange={e => setCaption(e.target.value)}
                        maxLength={220}
                        placeholder="Add a caption or campus location…"
                        className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)]/50 px-3.5 py-2.5 text-sm text-[var(--ink-primary)]"
                    />

                    {err && <p className="text-xs text-red-500 m-0">{err}</p>}

                    <div className="flex justify-end gap-2">
                        <button
                            type="button"
                            onClick={() => setCreateOpen(false)}
                            className="px-4 py-2 rounded-xl border border-[var(--border-subtle)] text-xs font-semibold text-[var(--ink-secondary)] cursor-pointer"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={uploading || !file}
                            className="px-4 py-2 rounded-xl bg-[var(--accent-primary)] text-white text-xs font-semibold disabled:opacity-60 cursor-pointer"
                        >
                            {uploading ? "Sharing…" : "Share Story"}
                        </button>
                    </div>
                </form>
            </ModalDialog>

            {/* Upgraded Ambient Story Viewer */}
            <Dialog.Root open={Boolean(activeStory)} onOpenChange={o => { if (!o) setViewerGroupIdx(null); }}>
                <Dialog.Portal>
                    <Dialog.Overlay className="fixed inset-0 z-[130] bg-black/85 backdrop-blur-md" />
                    <Dialog.Content
                        aria-label="Story viewer"
                        onTouchStart={e => { touchStartX.current = e.touches[0].clientX; }}
                        onTouchEnd={e => {
                            if (touchStartX.current === null) return;
                            const dx = e.changedTouches[0].clientX - touchStartX.current;
                            if (Math.abs(dx) > 40) advanceStory(dx < 0 ? 1 : -1);
                            touchStartX.current = null;
                        }}
                        className="fixed inset-0 z-[131] flex items-center justify-center p-3 sm:p-6 pointer-events-none"
                    >
                        <Dialog.Title className="sr-only">Campus Story</Dialog.Title>
                        <Dialog.Description className="sr-only">24 hour student story viewer</Dialog.Description>
                        {activeStory && activeGroup && (
                            <div className="relative w-full max-w-[430px] h-[min(760px,92dvh)] pointer-events-auto flex items-center justify-center">
                                {/* Outside-the-frame Desktop Prev / Next controls (never overlap story artwork) */}
                                {canGoPrev && (
                                    <button
                                        type="button"
                                        onClick={() => advanceStory(-1)}
                                        aria-label="Previous story"
                                        className="hidden sm:inline-flex items-center justify-center absolute -left-14 top-1/2 -translate-y-1/2 z-30 w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 text-white border border-white/15 backdrop-blur-md transition-colors cursor-pointer"
                                    >
                                        <ChevronLeft size={20} />
                                    </button>
                                )}
                                {canGoNext && (
                                    <button
                                        type="button"
                                        onClick={() => advanceStory(1)}
                                        aria-label="Next story"
                                        className="hidden sm:inline-flex items-center justify-center absolute -right-14 top-1/2 -translate-y-1/2 z-30 w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 text-white border border-white/15 backdrop-blur-md transition-colors cursor-pointer"
                                    >
                                        <ChevronRight size={20} />
                                    </button>
                                )}

                                {/* Main Story Card */}
                                <div
                                    onPointerDown={() => setPaused(true)}
                                    onPointerUp={() => setPaused(false)}
                                    className="relative w-full h-full rounded-3xl overflow-hidden bg-zinc-950 border border-white/15 shadow-2xl flex flex-col select-none"
                                >
                                    {/* Color-Matched Ambient Blurred Backdrop (eliminates harsh black bars) */}
                                    {activeStory.media_type !== "video" && (
                                        <img
                                            src={activeStory.media_url}
                                            alt=""
                                            aria-hidden="true"
                                            className="absolute inset-0 w-full h-full object-cover scale-125 blur-3xl opacity-60 brightness-50 pointer-events-none"
                                        />
                                    )}
                                    <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-transparent to-black/75 pointer-events-none" />

                                    {/* Top Progress Bars */}
                                    <div className="relative z-20 px-3.5 pt-3.5 flex gap-1.5">
                                        {activeGroup.stories.map((s, idx) => (
                                            <div key={s.id} className="flex-1 h-1 rounded-full bg-white/25 overflow-hidden">
                                                <div
                                                    className="h-full bg-white rounded-full transition-all duration-75"
                                                    style={{
                                                        width: idx < viewerItemIdx ? "100%" : idx === viewerItemIdx ? `${progress}%` : "0%"
                                                    }}
                                                />
                                            </div>
                                        ))}
                                    </div>

                                    {/* Header */}
                                    <div className="relative z-20 px-3.5 pt-3 flex items-center justify-between gap-2 text-white">
                                        <button
                                            type="button"
                                            onPointerDown={e => e.stopPropagation()}
                                            onClick={() => {
                                                setViewerGroupIdx(null);
                                                onOpenProfile(activeGroup.user_id);
                                            }}
                                            className="flex items-center gap-2.5 min-w-0 cursor-pointer"
                                        >
                                            <span className="story-ring-unseen p-[1.5px] rounded-full">
                                                <Avatar src={activeGroup.profile_picture} name={activeGroup.full_name} size="sm" />
                                            </span>
                                            <div className="text-left min-w-0">
                                                <div className="flex items-center gap-2">
                                                    <p className="text-xs font-semibold m-0 truncate">{activeGroup.full_name}</p>
                                                    {paused && (
                                                        <span className="px-1.5 py-0.5 rounded bg-white/20 text-[9px] font-mono uppercase tracking-wider">
                                                            Paused
                                                        </span>
                                                    )}
                                                </div>
                                                <p className="text-[11px] text-white/75 m-0">{formatRelativeTime(activeStory.created_at)}</p>
                                            </div>
                                        </button>
                                        <div className="flex items-center gap-1" onPointerDown={e => e.stopPropagation()}>
                                            <button
                                                type="button"
                                                onClick={() => setPaused(p => !p)}
                                                aria-label={paused ? "Resume story" : "Pause story"}
                                                className="w-8 h-8 rounded-full bg-black/40 hover:bg-black/65 inline-flex items-center justify-center cursor-pointer"
                                            >
                                                {paused ? <Play size={14} /> : <Pause size={14} />}
                                            </button>
                                            {activeGroup.user_id === user.id && (
                                                <button
                                                    type="button"
                                                    onClick={() => handleDeleteStory(activeStory.id)}
                                                    aria-label="Delete story"
                                                    className="w-8 h-8 rounded-full bg-black/40 hover:bg-red-500/85 inline-flex items-center justify-center cursor-pointer"
                                                >
                                                    <Trash2 size={14} />
                                                </button>
                                            )}
                                            <button
                                                type="button"
                                                onClick={() => setViewerGroupIdx(null)}
                                                aria-label="Close story"
                                                className="w-8 h-8 rounded-full bg-black/40 hover:bg-black/65 inline-flex items-center justify-center cursor-pointer"
                                            >
                                                <X size={15} />
                                            </button>
                                        </div>
                                    </div>

                                    {/* Media Stage + Mobile Tap Zones */}
                                    <div className="relative z-10 flex-1 flex items-center justify-center px-3 py-4 overflow-hidden">
                                        {canGoPrev && (
                                            <button
                                                type="button"
                                                onPointerDown={e => e.stopPropagation()}
                                                onClick={() => advanceStory(-1)}
                                                aria-label="Previous story tap zone"
                                                className="sm:hidden absolute left-0 top-0 bottom-0 w-[26%] z-20 bg-transparent cursor-pointer"
                                            />
                                        )}
                                        {canGoNext && (
                                            <button
                                                type="button"
                                                onPointerDown={e => e.stopPropagation()}
                                                onClick={() => advanceStory(1)}
                                                aria-label="Next story tap zone"
                                                className="sm:hidden absolute right-0 top-0 bottom-0 w-[26%] z-20 bg-transparent cursor-pointer"
                                            />
                                        )}

                                        {activeStory.media_type === "video" ? (
                                            <video
                                                src={activeStory.media_url}
                                                autoPlay
                                                controls
                                                onEnded={() => advanceStory(1)}
                                                className="max-w-full max-h-full rounded-2xl shadow-xl"
                                            />
                                        ) : (
                                            <img
                                                src={activeStory.media_url}
                                                alt={activeStory.caption || "Story"}
                                                className="max-w-full max-h-full rounded-2xl object-contain shadow-2xl ring-1 ring-white/10"
                                            />
                                        )}

                                        {/* Floating Emoji Reaction Bursts */}
                                        <AnimatePresence>
                                            {bursts.map(b => (
                                                <motion.span
                                                    key={b.id}
                                                    initial={{ opacity: 0, y: 20, x: b.xOffset, scale: 0.7 }}
                                                    animate={{ opacity: 1, y: -120, x: b.xOffset, scale: 1.45 }}
                                                    exit={{ opacity: 0 }}
                                                    transition={{ duration: 0.85, ease: "easeOut" }}
                                                    className="absolute bottom-6 left-1/2 -translate-x-1/2 text-3xl pointer-events-none z-30"
                                                >
                                                    {b.emoji}
                                                </motion.span>
                                            ))}
                                        </AnimatePresence>
                                    </div>

                                    {/* Caption + Interactive Quick-React Footer */}
                                    <div className="relative z-20 px-4 pb-4 pt-2 text-white space-y-2.5" onPointerDown={e => e.stopPropagation()}>
                                        {activeStory.caption && (
                                            <p className="text-sm font-medium m-0 drop-shadow-xs">{activeStory.caption}</p>
                                        )}
                                        <div className="flex items-center justify-between gap-2">
                                            <span className="text-[11px] text-white/75 flex items-center gap-1.5 tabular-nums">
                                                <Eye size={13} /> {activeStory.view_count} {activeStory.view_count === 1 ? "view" : "views"}
                                            </span>
                                            <div className="flex items-center gap-1.5">
                                                {QUICK_REACTIONS.map(emoji => (
                                                    <motion.button
                                                        key={emoji}
                                                        type="button"
                                                        whileHover={{ scale: 1.18 }}
                                                        whileTap={{ scale: 0.88 }}
                                                        onClick={() => triggerReaction(emoji)}
                                                        aria-label={`React ${emoji}`}
                                                        className="w-8 h-8 rounded-full bg-white/12 hover:bg-white/25 border border-white/10 flex items-center justify-center text-sm cursor-pointer"
                                                    >
                                                        {emoji}
                                                    </motion.button>
                                                ))}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}
                    </Dialog.Content>
                </Dialog.Portal>
            </Dialog.Root>
        </>
    );
}
