import React, { useRef, useState } from "react";
import {
    CalendarBlank,
    DotsThree,
    FileText,
    Image as ImageIcon,
    Megaphone,
    Paperclip,
    X
} from "@phosphor-icons/react";
import { api, formatFileSize } from "../../lib/api";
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

    const [quickText, setQuickText] = useState("");
    const [quickBusy, setQuickBusy] = useState(false);
    const [moreMenuOpen, setMoreMenuOpen] = useState(false);

    // Rich composer modal
    const [localModalOpen, setLocalModalOpen] = useState(false);
    const modalOpen = externalModalOpen ?? localModalOpen;
    const setModalOpen = (o: boolean) => {
        setLocalModalOpen(o);
        onExternalModalChange?.(o);
    };

    const [mode, setMode] = useState<"post" | "study" | "announcement">("post");
    const [text, setText] = useState("");
    const [studySubject, setStudySubject] = useState("");
    const [mediaFile, setMediaFile] = useState<File | null>(null);
    const [mediaPreview, setMediaPreview] = useState<string | null>(null);
    const [studyFile, setStudyFile] = useState<File | null>(null);
    const [err, setErr] = useState<string | null>(null);
    const [busy, setBusy] = useState(false);

    const mediaInputRef = useRef<HTMLInputElement | null>(null);
    const docInputRef = useRef<HTMLInputElement | null>(null);

    const clearModal = () => {
        if (mediaPreview) URL.revokeObjectURL(mediaPreview);
        setText("");
        setStudySubject("");
        setMediaFile(null);
        setMediaPreview(null);
        setStudyFile(null);
        setMode("post");
        setErr(null);
    };

    const openRich = (nextMode: "post" | "study" | "announcement", triggerPicker?: "media" | "doc") => {
        setMoreMenuOpen(false);
        if (quickText.trim() && !text.trim()) {
            setText(quickText);
            setQuickText("");
        }
        setMode(nextMode);
        setErr(null);
        setModalOpen(true);
        if (triggerPicker === "media") {
            window.setTimeout(() => mediaInputRef.current?.click(), 120);
        } else if (triggerPicker === "doc") {
            window.setTimeout(() => docInputRef.current?.click(), 120);
        }
    };

    const handleQuickSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        const trimmed = quickText.trim();
        if (!trimmed) {
            openRich("post");
            return;
        }
        if (quickBusy) return;
        setQuickBusy(true);
        const fd = new FormData();
        fd.append("content", trimmed);
        fd.append("postType", "post");
        const res = await api<{ post: Post }>("/api/posts", { method: "POST", body: fd });
        setQuickBusy(false);
        if (!res.ok || !res.data.success) {
            toast(res.data.message || "Could not publish post.", "error");
            return;
        }
        setQuickText("");
        onPublished(res.data.post);
        toast("Post published.", "success");
    };

    const handleRichSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setErr(null);
        const trimmed = text.trim();
        if (!trimmed && !mediaFile && !studyFile) {
            setErr("Add text, a photo/video, or a study file.");
            return;
        }
        if (busy) return;
        setBusy(true);
        const fd = new FormData();
        fd.append("content", trimmed);
        fd.append("postType", mode);
        if (studySubject.trim()) fd.append("studySubject", studySubject.trim());
        if (mediaFile) {
            fd.append(mediaFile.type.startsWith("image/") ? "postImage" : "postMedia", mediaFile);
        }
        if (studyFile) {
            fd.append("studyFile", studyFile);
        }
        const res = await api<{ post: Post }>("/api/posts", { method: "POST", body: fd });
        setBusy(false);
        if (!res.ok || !res.data.success) {
            setErr(res.data.message || "Could not publish post. Your draft is preserved.");
            return;
        }
        clearModal();
        setModalOpen(false);
        onPublished(res.data.post);
        toast("Post published.", "success");
    };

    return (
        <>
            <form
                onSubmit={handleQuickSubmit}
                className="bg-surface rounded-2xl border border-rule shadow-card p-4 flex flex-col gap-3"
            >
                <div className="flex items-center gap-3">
                    <Avatar name={user.fullName} src={user.profilePicture} size="md" />
                    <label htmlFor="quickComposerInput" className="sr-only">
                        Write a campus post
                    </label>
                    <input
                        id="quickComposerInput"
                        value={quickText}
                        onChange={e => setQuickText(e.target.value)}
                        maxLength={1000}
                        placeholder={`What do you want to share today, ${firstName}?`}
                        className="flex-1 h-[42px] px-4 rounded-xl bg-field border border-transparent focus:border-rule-strong focus:bg-surface text-sm text-ink placeholder:text-ink-muted transition-colors"
                    />
                </div>

                <div className="flex items-center justify-between gap-2 pt-3 border-t border-rule">
                    <div className="flex items-center gap-0.5 sm:gap-1.5 min-w-0 relative">
                        <button
                            type="button"
                            onClick={() => openRich("post", "media")}
                            className="btn-press inline-flex items-center gap-1.5 min-h-[36px] px-2.5 sm:px-3 rounded-xl text-xs font-semibold text-ink-2 hover:bg-field hover:text-ink cursor-pointer"
                        >
                            <ImageIcon size={17} className="text-terracotta shrink-0" />
                            <span>Photo/Video</span>
                        </button>

                        <button
                            type="button"
                            onClick={() => openRich("study")}
                            className="btn-press inline-flex items-center gap-1.5 min-h-[36px] px-2.5 sm:px-3 rounded-xl text-xs font-semibold text-ink-2 hover:bg-field hover:text-ink cursor-pointer"
                        >
                            <FileText size={17} className="text-ochre shrink-0" />
                            <span className="hidden sm:inline">Case Study</span>
                            <span className="sm:hidden">Study</span>
                        </button>

                        <div className="relative">
                            <button
                                type="button"
                                aria-label="More post options"
                                aria-expanded={moreMenuOpen}
                                onClick={() => setMoreMenuOpen(o => !o)}
                                className="btn-press inline-flex items-center justify-center w-8 h-8 rounded-xl text-ink-muted hover:bg-field hover:text-ink cursor-pointer"
                            >
                                <DotsThree size={20} weight="bold" />
                            </button>
                            {moreMenuOpen && (
                                <div className="absolute left-0 top-[calc(100%+6px)] z-30 w-48 bg-surface border border-rule rounded-xl shadow-popover p-1.5">
                                    <button
                                        type="button"
                                        onClick={() => { setMoreMenuOpen(false); onOpenEventModal(); }}
                                        className="flex items-center gap-2 w-full px-3 py-2 rounded-lg text-xs font-semibold text-ink hover:bg-field text-left cursor-pointer"
                                    >
                                        <CalendarBlank size={15} className="text-cobalt" /> Create Event
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => openRich("announcement")}
                                        className="flex items-center gap-2 w-full px-3 py-2 rounded-lg text-xs font-semibold text-ink hover:bg-field text-left cursor-pointer"
                                    >
                                        <Megaphone size={15} className="text-terracotta" /> Student Announcement
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>

                    <button
                        type="submit"
                        disabled={quickBusy}
                        className="btn-press shrink-0 min-h-[36px] px-5 sm:px-6 rounded-xl bg-cobalt text-xs font-semibold text-surface hover:bg-cobalt-hover disabled:opacity-55 cursor-pointer"
                    >
                        {quickBusy ? "Posting..." : "Post"}
                    </button>
                </div>
            </form>

            {/* RICH COMPOSER MODAL */}
            <ModalDialog
                open={modalOpen}
                onOpenChange={o => {
                    setModalOpen(o);
                    if (!o && !err) clearModal();
                }}
                title={
                    mode === "study"
                        ? "Share Case Study / Study Note"
                        : mode === "announcement"
                            ? "Student Announcement"
                            : "Create Post"
                }
                description={
                    mode === "announcement"
                        ? "Published under your student name with a Student notice badge."
                        : mode === "study"
                            ? "Attach a course subject and optional PDF, DOCX, PPTX, or ZIP note to share in both the feed and Files."
                            : undefined
                }
            >
                <form onSubmit={handleRichSubmit} className="flex flex-col gap-4">
                    {/* Mode Switcher */}
                    <div className="flex gap-1.5 bg-field p-1 rounded-xl">
                        {(
                            [
                                { id: "post", label: "Post" },
                                { id: "study", label: "Case Study" },
                                { id: "announcement", label: "Announcement" }
                            ] as const
                        ).map(tab => (
                            <button
                                key={tab.id}
                                type="button"
                                onClick={() => setMode(tab.id)}
                                className={`flex-1 min-h-[34px] rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                                    mode === tab.id ? "bg-surface text-cobalt shadow-xs" : "text-ink-2 hover:text-ink"
                                }`}
                            >
                                {tab.label}
                            </button>
                        ))}
                    </div>

                    {mode === "study" && (
                        <div>
                            <label htmlFor="studySubjectInput" className="block text-xs font-semibold text-ink mb-1">
                                Subject / Course Code
                            </label>
                            <input
                                id="studySubjectInput"
                                value={studySubject}
                                onChange={e => setStudySubject(e.target.value)}
                                maxLength={120}
                                placeholder="e.g., CS501 · Operating Systems Case Study"
                                className="w-full min-h-[40px] px-3.5 rounded-xl border border-rule-strong bg-surface text-sm text-ink"
                            />
                        </div>
                    )}

                    <div>
                        <div className="flex items-center justify-between mb-1">
                            <label htmlFor="richComposerText" className="text-xs font-semibold text-ink">Message</label>
                            <span className="font-mono text-[11px] text-ink-muted tabular-nums">{text.length} / 1000</span>
                        </div>
                        <textarea
                            id="richComposerText"
                            value={text}
                            onChange={e => setText(e.target.value)}
                            maxLength={1000}
                            rows={4}
                            placeholder="What's happening at JIS University, Agarpara?"
                            className="w-full p-3.5 rounded-xl border border-rule-strong bg-surface text-sm text-ink resize-y"
                        />
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        <label className="btn-press inline-flex items-center gap-1.5 min-h-[36px] px-3 rounded-xl border border-rule-strong bg-surface text-xs font-semibold text-ink hover:bg-field cursor-pointer">
                            <ImageIcon size={15} className="text-terracotta" /> Photo / Video
                            <input
                                ref={mediaInputRef}
                                type="file"
                                accept="image/jpeg,image/png,image/webp,video/mp4,video/webm"
                                hidden
                                onChange={e => {
                                    const f = e.target.files?.[0];
                                    if (!f) return;
                                    const maxBytes = f.type.startsWith("video/") ? 20 * 1024 * 1024 : 5 * 1024 * 1024;
                                    if (f.size > maxBytes) {
                                        setErr(f.type.startsWith("video/") ? "Video exceeds 20 MiB." : "Image exceeds 5 MiB.");
                                        e.target.value = "";
                                        return;
                                    }
                                    setErr(null);
                                    if (mediaPreview) URL.revokeObjectURL(mediaPreview);
                                    setMediaFile(f);
                                    setMediaPreview(URL.createObjectURL(f));
                                }}
                            />
                        </label>

                        <label className="btn-press inline-flex items-center gap-1.5 min-h-[36px] px-3 rounded-xl border border-rule-strong bg-surface text-xs font-semibold text-ink hover:bg-field cursor-pointer">
                            <Paperclip size={15} className="text-ochre" /> Attach Study File
                            <input
                                ref={docInputRef}
                                type="file"
                                accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.zip,.txt,.csv"
                                hidden
                                onChange={e => {
                                    const f = e.target.files?.[0];
                                    if (!f) return;
                                    if (f.size > 10 * 1024 * 1024) {
                                        setErr("Study file exceeds 10 MiB.");
                                        e.target.value = "";
                                        return;
                                    }
                                    setErr(null);
                                    setStudyFile(f);
                                    if (mode === "post") setMode("study");
                                }}
                            />
                        </label>
                    </div>

                    {mediaPreview && mediaFile && (
                        <div className="relative rounded-xl overflow-hidden border border-rule bg-field">
                            {mediaFile.type.startsWith("video/") ? (
                                <video src={mediaPreview} controls className="w-full max-h-56 object-contain block" />
                            ) : (
                                <img src={mediaPreview} alt="Upload preview" className="w-full max-h-56 object-cover block" />
                            )}
                            <button
                                type="button"
                                aria-label="Remove media"
                                onClick={() => {
                                    URL.revokeObjectURL(mediaPreview);
                                    setMediaFile(null);
                                    setMediaPreview(null);
                                    if (mediaInputRef.current) mediaInputRef.current.value = "";
                                }}
                                className="absolute top-2 right-2 w-7 h-7 rounded-full bg-ink/75 text-white inline-flex items-center justify-center cursor-pointer"
                            >
                                <X size={14} />
                            </button>
                        </div>
                    )}

                    {studyFile && (
                        <div className="flex items-center justify-between gap-3 rounded-xl bg-field border border-rule px-3.5 py-2.5 text-xs">
                            <div className="flex items-center gap-2 min-w-0">
                                <FileText size={18} className="text-cobalt shrink-0" />
                                <div className="min-w-0">
                                    <div className="font-semibold text-ink truncate">{studyFile.name}</div>
                                    <div className="text-ink-muted">{formatFileSize(studyFile.size)}</div>
                                </div>
                            </div>
                            <button
                                type="button"
                                aria-label="Remove study file"
                                onClick={() => {
                                    setStudyFile(null);
                                    if (docInputRef.current) docInputRef.current.value = "";
                                }}
                                className="text-crimson font-semibold bg-transparent border-0 cursor-pointer"
                            >
                                Remove
                            </button>
                        </div>
                    )}

                    {err && (
                        <div className="rounded-xl border border-crimson/35 bg-crimson-soft px-3.5 py-2.5 text-sm text-crimson" role="alert">
                            {err}
                        </div>
                    )}

                    <div className="flex justify-end gap-2.5 pt-2">
                        <button
                            type="button"
                            onClick={() => { clearModal(); setModalOpen(false); }}
                            className="btn-press min-h-[40px] px-4 rounded-xl border border-rule-strong bg-surface text-sm font-semibold text-ink cursor-pointer"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={busy}
                            className="btn-press min-h-[40px] px-5 rounded-xl bg-cobalt text-sm font-semibold text-surface hover:bg-cobalt-hover disabled:opacity-55 cursor-pointer"
                        >
                            {busy ? "Publishing..." : "Publish"}
                        </button>
                    </div>
                </form>
            </ModalDialog>
        </>
    );
}
