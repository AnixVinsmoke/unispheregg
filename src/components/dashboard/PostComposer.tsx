import React, { useRef, useState } from "react";
import { Calendar, FileText, Image as ImageIcon, Megaphone, Paperclip, X } from "lucide-react";
import { apiJson, formatFileSize } from "../../lib/api";
import type { Post, User } from "../../lib/types";
import { Avatar, ModalDialog, useToast } from "../ui";

interface Props {
    user: User;
    onPublished: (post: Post) => void;
    onOpenEventModal: () => void;
    externalModalOpen?: boolean;
    onExternalModalChange?: (open: boolean) => void;
}

export function PostComposer({
    user,
    onPublished,
    onOpenEventModal,
    externalModalOpen,
    onExternalModalChange
}: Props) {
    const { toast } = useToast();
    const firstName = (user.fullName || "Student").split(" ")[0];

    const [expanded, setExpanded] = useState(false);
    const [quickText, setQuickText] = useState("");
    const [postType, setPostType] = useState<"post" | "study" | "announcement">("post");
    const [studySubject, setStudySubject] = useState("");
    const [mediaFile, setMediaFile] = useState<File | null>(null);
    const [mediaPreview, setMediaPreview] = useState<string | null>(null);
    const [studyFile, setStudyFile] = useState<File | null>(null);
    const [quickBusy, setQuickBusy] = useState(false);
    const [dragging, setDragging] = useState(false);
    const mediaInputRef = useRef<HTMLInputElement | null>(null);
    const docInputRef = useRef<HTMLInputElement | null>(null);

    // Rich composer modal (for mobile FAB or external trigger)
    const [localModalOpen, setLocalModalOpen] = useState(false);
    const modalOpen = externalModalOpen ?? localModalOpen;
    const setModalOpen = (o: boolean) => {
        if (onExternalModalChange) onExternalModalChange(o);
        else setLocalModalOpen(o);
    };

    const attachMedia = (file: File | null) => {
        setMediaFile(file);
        if (mediaPreview) URL.revokeObjectURL(mediaPreview);
        setMediaPreview(file ? URL.createObjectURL(file) : null);
        if (file) setExpanded(true);
    };

    const resetComposer = () => {
        setQuickText("");
        setPostType("post");
        setStudySubject("");
        if (mediaPreview) URL.revokeObjectURL(mediaPreview);
        setMediaFile(null);
        setMediaPreview(null);
        setStudyFile(null);
        setExpanded(false);
    };

    const handlePublish = async (e?: React.FormEvent) => {
        if (e) e.preventDefault();
        if (!quickText.trim() && !mediaFile && !studyFile) {
            toast("Write something or attach media to post.", "error");
            return;
        }
        setQuickBusy(true);
        try {
            const fd = new FormData();
            fd.append("content", quickText.trim());
            fd.append("postType", postType);
            if (postType === "study" && studySubject.trim()) {
                fd.append("studySubject", studySubject.trim());
            }
            if (mediaFile) fd.append("postMedia", mediaFile);
            if (studyFile) fd.append("studyFile", studyFile);

            const res = await apiJson<{ post: Post }>("/api/posts", {
                method: "POST",
                body: fd
            });
            onPublished(res.post);
            resetComposer();
            setModalOpen(false);
            toast("Published to Campus Feed!", "success");
        } catch (err) {
            toast((err as Error).message || "Could not publish post.", "error");
        } finally {
            setQuickBusy(false);
        }
    };

    const composerInner = (
        <div
            onDragOver={e => { e.preventDefault(); setDragging(true); }}
            onDragLeave={() => setDragging(false)}
            onDrop={e => {
                e.preventDefault();
                setDragging(false);
                const dropped = e.dataTransfer.files?.[0];
                if (!dropped) return;
                if (dropped.type.startsWith("image/") || dropped.type.startsWith("video/")) {
                    attachMedia(dropped);
                } else {
                    setStudyFile(dropped);
                    setExpanded(true);
                }
            }}
            className={`space-y-3 transition-colors ${dragging ? "ring-2 ring-[var(--accent-primary)] rounded-xl p-1" : ""}`}
        >
            <div className="flex items-start gap-3">
                <Avatar src={user.profilePicture} name={user.fullName} size="sm" />
                <div className="flex-1 min-w-0">
                    <textarea
                        rows={expanded || modalOpen ? 3 : 1}
                        value={quickText}
                        onFocus={() => setExpanded(true)}
                        onChange={e => setQuickText(e.target.value)}
                        placeholder={`Share an update, ${firstName}…`}
                        className={`w-full resize-none rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)]/55 px-3.5 py-2.5 text-[15px] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:outline-none focus:border-[var(--accent-primary)] transition-all ${
                            expanded || modalOpen ? "" : "overflow-hidden"
                        }`}
                    />
                </div>
            </div>

            {(expanded || modalOpen) && (
                <div className="space-y-3 pl-0 sm:pl-11">
                    {/* Post type selector */}
                    <div className="flex flex-wrap items-center gap-1.5">
                        {[
                            { id: "post", label: "Update" },
                            { id: "study", label: "Case Study / Notes" },
                            { id: "announcement", label: "Announcement" }
                        ].map(opt => (
                            <button
                                key={opt.id}
                                type="button"
                                onClick={() => setPostType(opt.id as typeof postType)}
                                className={`btn-press px-3 py-1 rounded-full text-xs font-semibold cursor-pointer ${
                                    postType === opt.id
                                        ? "bg-[var(--accent-soft)] text-[var(--accent-ink)]"
                                        : "bg-[var(--bg-subtle)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                                }`}
                            >
                                {opt.label}
                            </button>
                        ))}
                    </div>

                    {postType === "study" && (
                        <input
                            type="text"
                            value={studySubject}
                            onChange={e => setStudySubject(e.target.value)}
                            placeholder="Subject or course code (e.g. CS501 · Operating Systems)"
                            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)]/50 px-3 py-2 text-xs text-[var(--ink-primary)]"
                        />
                    )}

                    {mediaPreview && (
                        <div className="relative rounded-xl overflow-hidden border border-[var(--border-subtle)] bg-[var(--bg-subtle)] max-h-[260px]">
                            {mediaFile?.type.startsWith("video/") ? (
                                <video src={mediaPreview} controls className="w-full max-h-[260px]" />
                            ) : (
                                <img src={mediaPreview} alt="Upload preview" className="w-full max-h-[260px] object-cover" />
                            )}
                            <button
                                type="button"
                                onClick={() => attachMedia(null)}
                                aria-label="Remove media"
                                className="absolute top-2 right-2 p-1.5 rounded-full bg-black/60 text-white hover:bg-black/80 cursor-pointer"
                            >
                                <X size={14} />
                            </button>
                        </div>
                    )}

                    {studyFile && (
                        <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-xs">
                            <span className="flex items-center gap-2 min-w-0">
                                <FileText size={15} className="text-[var(--accent-primary)] shrink-0" />
                                <span className="truncate font-medium text-[var(--ink-primary)]">{studyFile.name}</span>
                                <span className="text-[var(--ink-muted)] shrink-0">({formatFileSize(studyFile.size)})</span>
                            </span>
                            <button
                                type="button"
                                onClick={() => setStudyFile(null)}
                                aria-label="Remove attachment"
                                className="p-1 text-[var(--ink-muted)] hover:text-[var(--ink-primary)] cursor-pointer"
                            >
                                <X size={14} />
                            </button>
                        </div>
                    )}
                </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--border-subtle)]">
                <div className="flex items-center gap-1 sm:gap-1.5">
                    <button
                        type="button"
                        onClick={() => mediaInputRef.current?.click()}
                        className="btn-press inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)] cursor-pointer"
                    >
                        <ImageIcon size={15} strokeWidth={1.75} className="text-[var(--accent-primary)]" />
                        <span>Photo / Video</span>
                    </button>
                    <button
                        type="button"
                        onClick={() => docInputRef.current?.click()}
                        className="btn-press inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)] cursor-pointer"
                    >
                        <Paperclip size={15} strokeWidth={1.75} className="text-emerald-600 dark:text-emerald-400" />
                        <span className="hidden sm:inline">Notes / File</span>
                    </button>
                    <button
                        type="button"
                        onClick={onOpenEventModal}
                        className="btn-press inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)] cursor-pointer"
                    >
                        <Calendar size={15} strokeWidth={1.75} className="text-amber-600 dark:text-amber-400" />
                        <span className="hidden sm:inline">Event</span>
                    </button>
                </div>

                <div className="flex items-center gap-2">
                    {expanded && !modalOpen && (
                        <button
                            type="button"
                            onClick={resetComposer}
                            className="px-3 py-1.5 rounded-xl text-xs font-medium text-[var(--ink-muted)] hover:text-[var(--ink-primary)] cursor-pointer"
                        >
                            Cancel
                        </button>
                    )}
                    <button
                        type="button"
                        disabled={quickBusy || (!quickText.trim() && !mediaFile && !studyFile)}
                        onClick={() => handlePublish()}
                        className="btn-press min-h-[36px] px-4 rounded-xl bg-[var(--accent-primary)] text-white text-xs font-semibold hover:bg-[var(--accent-hover)] disabled:opacity-45 cursor-pointer"
                    >
                        {quickBusy ? "Posting…" : postType === "announcement" ? (
                            <span className="inline-flex items-center gap-1.5"><Megaphone size={13} /> Announce</span>
                        ) : "Post"}
                    </button>
                </div>
            </div>

            <input
                ref={mediaInputRef}
                type="file"
                accept="image/*,video/*"
                className="hidden"
                onChange={e => attachMedia(e.target.files?.[0] || null)}
            />
            <input
                ref={docInputRef}
                type="file"
                accept=".pdf,.doc,.docx,.ppt,.pptx,.txt,.md,.zip"
                className="hidden"
                onChange={e => {
                    const f = e.target.files?.[0] || null;
                    setStudyFile(f);
                    if (f) {
                        setPostType("study");
                        setExpanded(true);
                    }
                }}
            />
        </div>
    );

    return (
        <>
            <section className="jis-card rounded-2xl p-4">
                {composerInner}
            </section>

            <ModalDialog
                open={modalOpen}
                onOpenChange={setModalOpen}
                title="Create Campus Post"
                description="Share an update, study note, or campus announcement."
                maxWidth="max-w-[560px]"
            >
                {composerInner}
            </ModalDialog>
        </>
    );
}
