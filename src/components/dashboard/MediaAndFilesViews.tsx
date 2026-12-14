import React, { useState } from "react";
import {
    ArrowUpRight,
    DownloadSimple,
    FileText,
    Image as ImageIcon,
    Plus,
    Trash,
    VideoCamera
} from "@phosphor-icons/react";
import { api, formatFileSize, formatRelativeTime } from "../../lib/api";
import type { CampusFile, MediaItem, User } from "../../lib/types";
import { Avatar, ModalDialog, useToast } from "../ui";

/* =====================================================
   PHOTOS COLLECTION
===================================================== */

export function PhotosView({
    items,
    onOpenPost,
    onOpenProfile,
    onUploadPhoto
}: {
    items: MediaItem[];
    onOpenPost: (postId: number) => void;
    onOpenProfile: (userId: number) => void;
    onUploadPhoto: () => void;
}) {
    const [lightbox, setLightbox] = useState<MediaItem | null>(null);

    return (
        <div className="flex flex-col gap-4">
            <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                    <h1 className="text-2xl font-extrabold tracking-[-0.02em] text-ink m-0">Campus Photos</h1>
                    <p className="text-sm text-ink-2 mt-0.5 mb-0">Photos shared across JIS University posts.</p>
                </div>
                <button
                    type="button"
                    onClick={onUploadPhoto}
                    className="btn-press inline-flex items-center gap-1.5 min-h-[38px] px-4 rounded-xl bg-cobalt text-xs font-semibold text-surface hover:bg-cobalt-hover cursor-pointer"
                >
                    <Plus size={15} weight="bold" /> Share Photo
                </button>
            </div>

            {items.length > 0 ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {items.map(item => (
                        <button
                            key={item.post_id}
                            type="button"
                            onClick={() => setLightbox(item)}
                            className="group relative aspect-square rounded-2xl overflow-hidden border border-rule bg-surface shadow-card cursor-pointer text-left"
                        >
                            {item.image_url && (
                                <img
                                    src={item.image_url}
                                    alt={item.content || "Campus photo"}
                                    className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                                    loading="lazy"
                                />
                            )}
                            <div className="absolute inset-x-0 bottom-0 p-2.5 bg-gradient-to-t from-ink/80 via-ink/25 to-transparent text-white">
                                <div className="text-xs font-semibold truncate">{item.full_name || "JIS Student"}</div>
                                <div className="text-[10px] text-white/80 truncate">{formatRelativeTime(item.created_at)}</div>
                            </div>
                        </button>
                    ))}
                </div>
            ) : (
                <div className="bg-surface border border-dashed border-rule-strong rounded-2xl p-10 text-center">
                    <ImageIcon size={32} className="text-ink-muted mx-auto mb-2" />
                    <h2 className="text-base font-bold text-ink m-0">No campus photos yet</h2>
                    <p className="text-xs text-ink-2 mt-1 mb-0">Share a photo from the feed to populate this gallery.</p>
                </div>
            )}

            <ModalDialog
                open={Boolean(lightbox)}
                onOpenChange={o => { if (!o) setLightbox(null); }}
                title={lightbox?.full_name || "Campus Photo"}
                maxWidth="max-w-[680px]"
            >
                {lightbox && (
                    <div className="flex flex-col gap-3">
                        {lightbox.image_url && (
                            <img src={lightbox.image_url} alt={lightbox.content || "Photo"} className="w-full max-h-[65dvh] object-contain rounded-xl bg-field" />
                        )}
                        {lightbox.content && <p className="text-sm text-ink m-0">{lightbox.content}</p>}
                        <div className="flex items-center justify-between pt-2 border-t border-rule">
                            <button
                                type="button"
                                onClick={() => {
                                    const uid = lightbox.user_id;
                                    setLightbox(null);
                                    onOpenProfile(uid);
                                }}
                                className="flex items-center gap-2 bg-transparent border-0 p-0 cursor-pointer"
                            >
                                <Avatar name={lightbox.full_name} src={lightbox.profile_picture} size="xs" />
                                <span className="text-xs font-semibold text-ink">{lightbox.full_name || "JIS Student"}</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    const pid = lightbox.post_id;
                                    setLightbox(null);
                                    onOpenPost(pid);
                                }}
                                className="btn-press inline-flex items-center gap-1 min-h-[34px] px-3 rounded-xl bg-cobalt text-xs font-semibold text-surface cursor-pointer"
                            >
                                View source post <ArrowUpRight size={14} />
                            </button>
                        </div>
                    </div>
                )}
            </ModalDialog>
        </div>
    );
}

/* =====================================================
   WATCH VIDEOS COLLECTION
===================================================== */

export function WatchVideosView({
    items,
    onOpenPost,
    onOpenProfile,
    onUploadVideo
}: {
    items: MediaItem[];
    onOpenPost: (postId: number) => void;
    onOpenProfile: (userId: number) => void;
    onUploadVideo: () => void;
}) {
    return (
        <div className="flex flex-col gap-4">
            <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                    <h1 className="text-2xl font-extrabold tracking-[-0.02em] text-ink m-0">Watch Videos</h1>
                    <p className="text-sm text-ink-2 mt-0.5 mb-0">Short clips, lab demos, and event highlights shared by students.</p>
                </div>
                <button
                    type="button"
                    onClick={onUploadVideo}
                    className="btn-press inline-flex items-center gap-1.5 min-h-[38px] px-4 rounded-xl bg-cobalt text-xs font-semibold text-surface hover:bg-cobalt-hover cursor-pointer"
                >
                    <Plus size={15} weight="bold" /> Upload Video
                </button>
            </div>

            {items.length > 0 ? (
                <div className="flex flex-col gap-4">
                    {items.map(item => (
                        <article key={item.post_id} className="bg-surface rounded-2xl border border-rule shadow-card overflow-hidden">
                            {item.video_url && (
                                <video
                                    src={item.video_url}
                                    controls
                                    preload="metadata"
                                    playsInline
                                    className="w-full max-h-[420px] bg-ink block"
                                />
                            )}
                            <div className="p-4 flex flex-wrap items-center justify-between gap-3">
                                <button
                                    type="button"
                                    onClick={() => onOpenProfile(item.user_id)}
                                    className="flex items-center gap-2.5 text-left bg-transparent border-0 p-0 cursor-pointer min-w-0"
                                >
                                    <Avatar name={item.full_name} src={item.profile_picture} size="sm" />
                                    <div className="min-w-0">
                                        <div className="text-sm font-bold text-ink truncate">{item.full_name || "JIS Student"}</div>
                                        <div className="text-xs text-ink-muted truncate">
                                            {item.content || formatRelativeTime(item.created_at)}
                                        </div>
                                    </div>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => onOpenPost(item.post_id)}
                                    className="btn-press inline-flex items-center gap-1 min-h-[34px] px-3 rounded-xl border border-rule-strong bg-field text-xs font-semibold text-ink cursor-pointer"
                                >
                                    Open post <ArrowUpRight size={14} />
                                </button>
                            </div>
                        </article>
                    ))}
                </div>
            ) : (
                <div className="bg-surface border border-dashed border-rule-strong rounded-2xl p-10 text-center">
                    <VideoCamera size={32} className="text-ink-muted mx-auto mb-2" />
                    <h2 className="text-base font-bold text-ink m-0">No videos shared yet</h2>
                    <p className="text-xs text-ink-2 mt-1 mb-0">Upload an MP4 or WebM clip (up to 20 MiB) from the composer or above.</p>
                </div>
            )}
        </div>
    );
}

/* =====================================================
   CAMPUS FILES & STUDY RESOURCES
===================================================== */

export function FilesView({
    user,
    files,
    onRefresh,
    onOpenPost
}: {
    user: User;
    files: CampusFile[];
    onRefresh: () => void;
    onOpenPost: (postId: number) => void;
}) {
    const { toast } = useToast();
    const [search, setSearch] = useState("");
    const [uploadOpen, setUploadOpen] = useState(false);
    const [title, setTitle] = useState("");
    const [subject, setSubject] = useState("");
    const [file, setFile] = useState<File | null>(null);
    const [err, setErr] = useState<string | null>(null);
    const [busy, setBusy] = useState(false);

    const q = search.trim().toLowerCase();
    const visible = files.filter(
        f => !q || `${f.title} ${f.subject} ${f.original_name} ${f.uploader_name || ""}`.toLowerCase().includes(q)
    );

    const handleUpload = async (e: React.FormEvent) => {
        e.preventDefault();
        setErr(null);
        if (!file) {
            setErr("Select a file to upload.");
            return;
        }
        setBusy(true);
        const fd = new FormData();
        fd.append("file", file);
        fd.append("title", title.trim() || file.name);
        fd.append("subject", subject.trim() || user.department || "General");
        const res = await api("/api/files", { method: "POST", body: fd });
        setBusy(false);
        if (!res.ok || !res.data.success) {
            setErr(res.data.message || "Upload failed.");
            return;
        }
        setTitle("");
        setSubject("");
        setFile(null);
        setUploadOpen(false);
        toast("Study file uploaded.", "success");
        onRefresh();
    };

    const handleDelete = async (fileId: number) => {
        const res = await api(`/api/files/${fileId}`, { method: "DELETE" });
        if (res.ok) {
            toast("File removed.", "info");
            onRefresh();
        }
    };

    return (
        <div className="flex flex-col gap-4">
            <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                    <h1 className="text-2xl font-extrabold tracking-[-0.02em] text-ink m-0">Study Files</h1>
                    <p className="text-sm text-ink-2 mt-0.5 mb-0">Lecture notes, lab manuals, and case-study attachments.</p>
                </div>
                <button
                    type="button"
                    onClick={() => setUploadOpen(true)}
                    className="btn-press inline-flex items-center gap-1.5 min-h-[38px] px-4 rounded-xl bg-cobalt text-xs font-semibold text-surface hover:bg-cobalt-hover cursor-pointer"
                >
                    <Plus size={15} weight="bold" /> Upload File
                </button>
            </div>

            <input
                type="search"
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Filter by title, subject, or filename..."
                aria-label="Filter study files"
                className="w-full min-h-[40px] px-3.5 rounded-xl border border-rule bg-surface text-sm text-ink"
            />

            {visible.length > 0 ? (
                <div className="flex flex-col gap-2.5">
                    {visible.map(f => {
                        const canDel = f.user_id === user.id || user.isAdmin;
                        return (
                            <article key={f.id} className="bg-surface rounded-2xl border border-rule shadow-card p-4 flex flex-wrap items-center justify-between gap-3">
                                <div className="flex items-center gap-3 min-w-0 flex-1">
                                    <span className="w-10 h-10 rounded-xl bg-cobalt-soft text-cobalt inline-flex items-center justify-center shrink-0">
                                        <FileText size={20} />
                                    </span>
                                    <div className="min-w-0">
                                        <h2 className="text-sm font-bold text-ink m-0 truncate">{f.title}</h2>
                                        <p className="text-xs text-ink-muted m-0 mt-0.5 truncate">
                                            {f.subject || "General"} · {formatFileSize(f.size_bytes)} · Shared by {f.uploader_name || "Student"} · {formatRelativeTime(f.created_at)}
                                        </p>
                                    </div>
                                </div>
                                <div className="flex items-center gap-1.5 shrink-0">
                                    {f.post_id && (
                                        <button
                                            type="button"
                                            onClick={() => onOpenPost(f.post_id!)}
                                            className="btn-press min-h-[34px] px-3 rounded-xl border border-rule bg-field text-xs font-semibold text-ink-2 hover:text-ink cursor-pointer"
                                        >
                                            Post
                                        </button>
                                    )}
                                    <a
                                        href={f.file_url}
                                        download={f.original_name || true}
                                        className="btn-press inline-flex items-center gap-1 min-h-[34px] px-3 rounded-xl bg-cobalt text-xs font-semibold text-surface no-underline hover:bg-cobalt-hover"
                                    >
                                        <DownloadSimple size={14} /> Download
                                    </a>
                                    {canDel && (
                                        <button
                                            type="button"
                                            aria-label="Delete file"
                                            onClick={() => handleDelete(f.id)}
                                            className="btn-press w-8 h-8 rounded-xl bg-crimson-soft text-crimson inline-flex items-center justify-center cursor-pointer"
                                        >
                                            <Trash size={15} />
                                        </button>
                                    )}
                                </div>
                            </article>
                        );
                    })}
                </div>
            ) : (
                <div className="bg-surface border border-dashed border-rule-strong rounded-2xl p-10 text-center">
                    <FileText size={32} className="text-ink-muted mx-auto mb-2" />
                    <h2 className="text-base font-bold text-ink m-0">No matching files</h2>
                    <p className="text-xs text-ink-2 mt-1 mb-0">Upload PDF, DOCX, PPTX, XLSX, ZIP, or TXT notes (max 10 MiB).</p>
                </div>
            )}

            <ModalDialog open={uploadOpen} onOpenChange={setUploadOpen} title="Upload Study File">
                <form onSubmit={handleUpload} className="flex flex-col gap-3.5">
                    <div>
                        <label htmlFor="fileTitle" className="block text-xs font-bold text-ink mb-1">Title</label>
                        <input id="fileTitle" required maxLength={120} value={title} onChange={e => setTitle(e.target.value)} placeholder="e.g., Data Structures Unit 3 Notes" className="w-full min-h-[40px] px-3 rounded-xl border border-rule-strong bg-surface text-sm" />
                    </div>
                    <div>
                        <label htmlFor="fileSubj" className="block text-xs font-bold text-ink mb-1">Subject / Department</label>
                        <input id="fileSubj" maxLength={80} value={subject} onChange={e => setSubject(e.target.value)} placeholder="e.g., Computer Science · Sem 5" className="w-full min-h-[40px] px-3 rounded-xl border border-rule-strong bg-surface text-sm" />
                    </div>
                    <div>
                        <label className="block text-xs font-bold text-ink mb-1">Document (PDF, DOCX, PPTX, ZIP, TXT — max 10 MiB)</label>
                        <input
                            type="file"
                            required
                            accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.zip,.txt,.csv"
                            onChange={e => setFile(e.target.files?.[0] || null)}
                            className="w-full text-xs text-ink-2"
                        />
                    </div>
                    {err && <div className="rounded-xl border border-crimson/35 bg-crimson-soft px-3 py-2 text-xs text-crimson">{err}</div>}
                    <div className="flex justify-end gap-2 pt-2">
                        <button type="button" onClick={() => setUploadOpen(false)} className="btn-press min-h-[38px] px-4 rounded-xl border border-rule-strong text-xs font-semibold cursor-pointer">Cancel</button>
                        <button type="submit" disabled={busy} className="btn-press min-h-[38px] px-5 rounded-xl bg-cobalt text-xs font-semibold text-surface cursor-pointer">{busy ? "Uploading..." : "Upload"}</button>
                    </div>
                </form>
            </ModalDialog>
        </div>
    );
}
