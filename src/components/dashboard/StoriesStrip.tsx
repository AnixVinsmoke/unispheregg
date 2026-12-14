import React, { useEffect, useRef, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import {
    CaretLeft,
    CaretRight,
    Eye,
    Image as ImageIcon,
    Pause,
    Play,
    Plus,
    Trash,
    X
} from "@phosphor-icons/react";
import { api, formatRelativeTime, prefersReducedMotion } from "../../lib/api";
import type { StoryGroup, User } from "../../lib/types";
import { Avatar, ModalDialog, useToast } from "../ui";

interface Props {
    user: User;
    groups: StoryGroup[];
    onRefresh: () => void;
    onOpenProfile: (userId: number) => void;
}

export function StoriesStrip({ user, groups, onRefresh, onOpenProfile }: Props) {
    const { toast } = useToast();
    const stripRef = useRef<HTMLDivElement | null>(null);
    const [createOpen, setCreateOpen] = useState(false);
    const [file, setFile] = useState<File | null>(null);
    const [preview, setPreview] = useState<string | null>(null);
    const [caption, setCaption] = useState("");
    const [uploading, setUploading] = useState(false);
    const [err, setErr] = useState<string | null>(null);

    // Viewer state
    const [viewerGroupIdx, setViewerGroupIdx] = useState<number | null>(null);
    const [viewerItemIdx, setViewerItemIdx] = useState(0);
    const [paused, setPaused] = useState(false);
    const [progress, setProgress] = useState(0);
    const touchStartX = useRef<number | null>(null);

    const activeGroup = viewerGroupIdx !== null ? groups[viewerGroupIdx] : null;
    const activeStory = activeGroup ? activeGroup.stories[viewerItemIdx] : null;

    // Mark seen when opening a story
    useEffect(() => {
        if (!activeStory) return;
        setProgress(0);
        if (!activeStory.seen_by_me) {
            api(`/api/stories/${activeStory.id}/view`, { method: "POST" }).then(() => {
                onRefresh();
            });
        }
    }, [activeStory?.id]);

    // Auto-advance timer for photo stories (respects pause & reduced motion)
    useEffect(() => {
        if (!activeStory || paused || activeStory.media_type === "video") return;
        const duration = prefersReducedMotion() ? 9000 : 5000;
        const stepMs = 50;
        const timer = window.setInterval(() => {
            setProgress(prev => {
                const next = prev + (stepMs / duration) * 100;
                if (next >= 100) {
                    goNext();
                    return 0;
                }
                return next;
            });
        }, stepMs);
        return () => window.clearInterval(timer);
    }, [activeStory?.id, paused, viewerGroupIdx, viewerItemIdx, groups.length]);

    const goNext = () => {
        if (viewerGroupIdx === null) return;
        const grp = groups[viewerGroupIdx];
        if (!grp) return;
        if (viewerItemIdx + 1 < grp.stories.length) {
            setViewerItemIdx(i => i + 1);
            setProgress(0);
        } else if (viewerGroupIdx + 1 < groups.length) {
            setViewerGroupIdx(g => (g !== null ? g + 1 : null));
            setViewerItemIdx(0);
            setProgress(0);
        } else {
            setViewerGroupIdx(null);
        }
    };

    const goPrev = () => {
        if (viewerGroupIdx === null) return;
        if (viewerItemIdx > 0) {
            setViewerItemIdx(i => i - 1);
            setProgress(0);
        } else if (viewerGroupIdx > 0) {
            const prevGrp = groups[viewerGroupIdx - 1];
            setViewerGroupIdx(viewerGroupIdx - 1);
            setViewerItemIdx(Math.max(0, prevGrp.stories.length - 1));
            setProgress(0);
        }
    };

    // Keyboard navigation in story viewer
    useEffect(() => {
        if (viewerGroupIdx === null) return;
        const onKey = (e: KeyboardEvent) => {
            if (e.key === "ArrowRight") { e.preventDefault(); goNext(); }
            else if (e.key === "ArrowLeft") { e.preventDefault(); goPrev(); }
            else if (e.key === " ") { e.preventDefault(); setPaused(p => !p); }
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [viewerGroupIdx, viewerItemIdx, groups.length]);

    const resetCreate = () => {
        if (preview) URL.revokeObjectURL(preview);
        setFile(null);
        setPreview(null);
        setCaption("");
        setErr(null);
    };

    const handlePublishStory = async (e: React.FormEvent) => {
        e.preventDefault();
        setErr(null);
        if (!file) {
            setErr("Select a photo or short video first.");
            return;
        }
        setUploading(true);
        const fd = new FormData();
        fd.append("storyMedia", file);
        fd.append("caption", caption.trim());
        const res = await api("/api/stories", { method: "POST", body: fd });
        setUploading(false);
        if (!res.ok || !res.data.success) {
            setErr(res.data.message || "Could not publish story.");
            return;
        }
        resetCreate();
        setCreateOpen(false);
        toast("Story shared for 24 hours.", "success");
        onRefresh();
    };

    const handleDeleteStory = async () => {
        if (!activeStory) return;
        const res = await api(`/api/stories/${activeStory.id}`, { method: "DELETE" });
        if (res.ok) {
            toast("Story removed.", "success");
            setViewerGroupIdx(null);
            onRefresh();
        }
    };

    const scrollStrip = (dir: number) => {
        stripRef.current?.scrollBy({ left: dir * 260, behavior: prefersReducedMotion() ? "auto" : "smooth" });
    };

    return (
        <div className="relative group/stories" aria-label="Campus stories">
            <div
                ref={stripRef}
                className="flex items-stretch gap-2.5 overflow-x-auto no-scrollbar pb-0.5 scroll-smooth"
            >
                {/* Tile 1: White Create Story Tile (matches reference) */}
                <button
                    type="button"
                    onClick={() => setCreateOpen(true)}
                    className="btn-press group shrink-0 w-[104px] sm:w-[112px] aspect-[3/4.1] rounded-2xl bg-surface border border-rule shadow-card p-3 flex flex-col items-center justify-center gap-2 text-center hover:border-cobalt/40 cursor-pointer"
                >
                    <span className="w-9 h-9 rounded-xl border-2 border-cobalt/25 bg-cobalt-soft/60 text-cobalt inline-flex items-center justify-center group-hover:bg-cobalt group-hover:text-surface group-hover:border-cobalt transition-colors">
                        <Plus size={18} weight="bold" />
                    </span>
                    <span className="text-[11px] font-semibold text-ink leading-tight">
                        Create Story
                    </span>
                </button>

                {/* Active 24h Student Stories */}
                {groups.map((grp, idx) => {
                    const latest = grp.stories[grp.stories.length - 1];
                    const shortName = grp.user_id === user.id ? "Your Story" : (grp.full_name || "Student").split(" ").slice(0, 2).join(" ");
                    return (
                        <button
                            key={grp.user_id}
                            type="button"
                            onClick={() => {
                                setViewerGroupIdx(idx);
                                setViewerItemIdx(0);
                                setPaused(false);
                            }}
                            className="btn-press group relative shrink-0 w-[104px] sm:w-[112px] aspect-[3/4.1] rounded-2xl overflow-hidden border border-rule shadow-card bg-ink text-left cursor-pointer"
                        >
                            {latest.media_type === "video" ? (
                                <video
                                    src={latest.media_url}
                                    muted
                                    playsInline
                                    preload="metadata"
                                    className="absolute inset-0 w-full h-full object-cover"
                                />
                            ) : (
                                <img
                                    src={latest.media_url}
                                    alt={`${grp.full_name || "Student"}'s story`}
                                    className="absolute inset-0 w-full h-full object-cover group-hover:scale-[1.04] transition-transform duration-300"
                                />
                            )}
                            <div
                                aria-hidden="true"
                                className="absolute inset-0 bg-gradient-to-t from-ink/85 via-ink/15 to-transparent"
                            />
                            <div className="relative h-full p-2.5 flex flex-col justify-end items-center text-center">
                                <span
                                    className={`p-[2px] rounded-full mb-1.5 ${
                                        grp.has_unseen
                                            ? "bg-gradient-to-tr from-cobalt to-terracotta"
                                            : "bg-surface/65"
                                    }`}
                                >
                                    <span className="block rounded-full p-[1.5px] bg-surface">
                                        <Avatar name={grp.full_name} src={grp.profile_picture} size="xs" />
                                    </span>
                                </span>
                                <span className="text-[11px] font-semibold text-surface leading-tight truncate w-full">
                                    {shortName}
                                </span>
                            </div>
                        </button>
                    );
                })}
            </div>

            {groups.length >= 4 && (
                <>
                    <button
                        type="button"
                        aria-label="Scroll stories left"
                        onClick={() => scrollStrip(-1)}
                        className="hidden sm:inline-flex opacity-0 group-hover/stories:opacity-100 focus:opacity-100 transition-opacity absolute left-1.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-surface/95 border border-rule shadow-card items-center justify-center text-ink cursor-pointer"
                    >
                        <CaretLeft size={16} weight="bold" />
                    </button>
                    <button
                        type="button"
                        aria-label="Scroll stories right"
                        onClick={() => scrollStrip(1)}
                        className="hidden sm:inline-flex opacity-0 group-hover/stories:opacity-100 focus:opacity-100 transition-opacity absolute right-1.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-surface/95 border border-rule shadow-card items-center justify-center text-ink cursor-pointer"
                    >
                        <CaretRight size={16} weight="bold" />
                    </button>
                </>
            )}

            {/* CREATE STORY MODAL */}
            <ModalDialog
                open={createOpen}
                onOpenChange={o => {
                    setCreateOpen(o);
                    if (!o) resetCreate();
                }}
                title="Create Campus Story"
                description="Share a photo or short video visible to approved JIS Campus members for 24 hours."
            >
                <form onSubmit={handlePublishStory} className="flex flex-col gap-4">
                    <label className="flex flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-rule-strong bg-field/70 hover:bg-field p-6 text-center cursor-pointer transition-colors">
                        {preview ? (
                            file?.type.startsWith("video/") ? (
                                <video src={preview} controls muted className="max-h-60 rounded-xl" />
                            ) : (
                                <img src={preview} alt="Story preview" className="max-h-60 rounded-xl object-contain" />
                            )
                        ) : (
                            <>
                                <ImageIcon size={28} className="text-cobalt" />
                                <span className="text-sm font-semibold text-ink">Choose a photo or short video</span>
                                <span className="text-xs text-ink-muted">JPG, PNG, WebP (up to 5 MiB) or MP4/WebM (up to 20 MiB)</span>
                            </>
                        )}
                        <input
                            type="file"
                            accept="image/jpeg,image/png,image/webp,video/mp4,video/webm"
                            hidden
                            onChange={e => {
                                const f = e.target.files?.[0];
                                if (!f) return;
                                setErr(null);
                                if (preview) URL.revokeObjectURL(preview);
                                setFile(f);
                                setPreview(URL.createObjectURL(f));
                            }}
                        />
                    </label>

                    <div>
                        <label htmlFor="storyCaption" className="block text-sm font-semibold text-ink mb-1">
                            Caption (optional)
                        </label>
                        <input
                            id="storyCaption"
                            maxLength={200}
                            value={caption}
                            onChange={e => setCaption(e.target.value)}
                            placeholder="What's happening around Agarpara?"
                            className="w-full min-h-[42px] px-3.5 rounded-xl border border-rule-strong bg-surface text-sm text-ink"
                        />
                    </div>

                    {err && (
                        <div className="rounded-xl border border-crimson/35 bg-crimson-soft px-3.5 py-2.5 text-sm text-crimson" role="alert">
                            {err}
                        </div>
                    )}

                    <div className="flex justify-end gap-2.5 pt-2">
                        <button
                            type="button"
                            onClick={() => { resetCreate(); setCreateOpen(false); }}
                            className="btn-press min-h-[40px] px-4 rounded-xl border border-rule-strong text-sm font-semibold text-ink cursor-pointer"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={uploading || !file}
                            className="btn-press min-h-[40px] px-5 rounded-xl bg-cobalt text-sm font-semibold text-surface hover:bg-cobalt-hover disabled:opacity-55 cursor-pointer"
                        >
                            {uploading ? "Sharing..." : "Share Story"}
                        </button>
                    </div>
                </form>
            </ModalDialog>

            {/* STORY VIEWER MODAL */}
            <Dialog.Root
                open={viewerGroupIdx !== null && Boolean(activeStory)}
                onOpenChange={o => { if (!o) setViewerGroupIdx(null); }}
            >
                <Dialog.Portal>
                    <Dialog.Overlay className="dialog-overlay fixed inset-0 z-[120] bg-ink/85 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6">
                        <Dialog.Content
                            className="dialog-content relative w-full max-w-[420px] h-[min(740px,88dvh)] rounded-3xl overflow-hidden bg-[#0F121A] text-surface shadow-2xl flex flex-col"
                            onTouchStart={e => { touchStartX.current = e.touches[0]?.clientX ?? null; }}
                            onTouchEnd={e => {
                                if (touchStartX.current === null) return;
                                const dx = (e.changedTouches[0]?.clientX ?? 0) - touchStartX.current;
                                touchStartX.current = null;
                                if (Math.abs(dx) > 45) {
                                    if (dx > 0) goPrev();
                                    else goNext();
                                }
                            }}
                        >
                            <Dialog.Title className="sr-only">
                                {activeGroup?.full_name || "Student"} story viewer
                            </Dialog.Title>

                            {/* Progress Segments */}
                            {activeGroup && activeStory && (
                                <div className="relative z-20 px-4 pt-3.5 pb-2 flex flex-col gap-3 bg-gradient-to-b from-black/70 to-transparent">
                                    <div className="flex gap-1.5">
                                        {activeGroup.stories.map((st, sIdx) => (
                                            <div key={st.id} className="h-1 flex-1 rounded-full bg-white/25 overflow-hidden">
                                                <div
                                                    className="h-full bg-white rounded-full transition-[width] duration-75"
                                                    style={{
                                                        width:
                                                            sIdx < viewerItemIdx
                                                                ? "100%"
                                                                : sIdx === viewerItemIdx
                                                                    ? `${Math.min(100, progress)}%`
                                                                    : "0%"
                                                    }}
                                                />
                                            </div>
                                        ))}
                                    </div>

                                    <div className="flex items-center justify-between gap-2">
                                        <button
                                            type="button"
                                            onClick={() => {
                                                const uid = activeGroup.user_id;
                                                setViewerGroupIdx(null);
                                                onOpenProfile(uid);
                                            }}
                                            className="flex items-center gap-2.5 text-left bg-transparent border-0 p-0 cursor-pointer min-w-0"
                                        >
                                            <Avatar name={activeGroup.full_name} src={activeGroup.profile_picture} size="sm" />
                                            <div className="min-w-0">
                                                <div className="text-sm font-semibold text-white truncate">
                                                    {activeGroup.full_name || "JIS Student"}
                                                </div>
                                                <div className="text-[11px] text-white/75">
                                                    {formatRelativeTime(activeStory.created_at)}
                                                </div>
                                            </div>
                                        </button>

                                        <div className="flex items-center gap-1">
                                            <button
                                                type="button"
                                                aria-label={paused ? "Resume story" : "Pause story"}
                                                onClick={() => setPaused(p => !p)}
                                                className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 text-white inline-flex items-center justify-center cursor-pointer"
                                            >
                                                {paused ? <Play size={15} weight="fill" /> : <Pause size={15} weight="fill" />}
                                            </button>
                                            {(activeStory.user_id === user.id || user.isAdmin) && (
                                                <button
                                                    type="button"
                                                    aria-label="Delete story"
                                                    onClick={handleDeleteStory}
                                                    className="w-8 h-8 rounded-full bg-white/15 hover:bg-crimson text-white inline-flex items-center justify-center cursor-pointer"
                                                >
                                                    <Trash size={15} />
                                                </button>
                                            )}
                                            <Dialog.Close asChild>
                                                <button
                                                    type="button"
                                                    aria-label="Close story viewer"
                                                    className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 text-white inline-flex items-center justify-center cursor-pointer"
                                                >
                                                    <X size={16} weight="bold" />
                                                </button>
                                            </Dialog.Close>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* Media Canvas */}
                            {activeStory && (
                                <div className="absolute inset-0 flex items-center justify-center bg-black">
                                    {activeStory.media_type === "video" ? (
                                        <video
                                            key={activeStory.id}
                                            src={activeStory.media_url}
                                            controls
                                            playsInline
                                            onEnded={goNext}
                                            className="w-full h-full object-contain"
                                        />
                                    ) : (
                                        <img
                                            key={activeStory.id}
                                            src={activeStory.media_url}
                                            alt={activeStory.caption || "Student story"}
                                            className="w-full h-full object-cover"
                                        />
                                    )}
                                </div>
                            )}

                            {/* Prev / Next Navigation Buttons */}
                            <button
                                type="button"
                                aria-label="Previous story"
                                onClick={goPrev}
                                className="absolute left-2.5 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-black/45 hover:bg-black/70 text-white inline-flex items-center justify-center cursor-pointer"
                            >
                                <CaretLeft size={18} weight="bold" />
                            </button>
                            <button
                                type="button"
                                aria-label="Next story"
                                onClick={goNext}
                                className="absolute right-2.5 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-black/45 hover:bg-black/70 text-white inline-flex items-center justify-center cursor-pointer"
                            >
                                <CaretRight size={18} weight="bold" />
                            </button>

                            {/* Bottom Caption & View Count */}
                            {activeStory && (
                                <div className="relative z-20 mt-auto px-5 py-4 bg-gradient-to-t from-black/80 via-black/40 to-transparent">
                                    {activeStory.caption && (
                                        <p className="text-sm text-white m-0 leading-relaxed">{activeStory.caption}</p>
                                    )}
                                    {activeStory.user_id === user.id && (
                                        <div className="inline-flex items-center gap-1.5 text-xs text-white/80 mt-2">
                                            <Eye size={14} />
                                            <span>{activeStory.view_count} {activeStory.view_count === 1 ? "view" : "views"}</span>
                                        </div>
                                    )}
                                </div>
                            )}
                        </Dialog.Content>
                    </Dialog.Overlay>
                </Dialog.Portal>
            </Dialog.Root>
        </div>
    );
}
