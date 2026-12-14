import React, { useState } from "react";
import {
    ChatCircleDots,
    CheckCircle,
    Plus,
    ShoppingBag,
    Tag,
    Trash
} from "@phosphor-icons/react";
import { api, formatRelativeTime } from "../../lib/api";
import type { MarketplaceListing, User } from "../../lib/types";
import { Avatar, Badge, ModalDialog, useToast } from "../ui";

const CATEGORIES = [
    "Books & Notes",
    "Electronics",
    "Lab Gear",
    "Hostel & Dorm",
    "Cycles & Commute",
    "Other"
];

interface Props {
    user: User;
    listings: MarketplaceListing[];
    onRefresh: () => void;
    onMessageSeller: (sellerId: number) => void;
    onOpenProfile: (userId: number) => void;
}

export function MarketplaceView({ user, listings, onRefresh, onMessageSeller, onOpenProfile }: Props) {
    const { toast } = useToast();
    const [search, setSearch] = useState("");
    const [category, setCategory] = useState("all");
    const [statusFilter, setStatusFilter] = useState<"available" | "all" | "mine">("available");
    const [selected, setSelected] = useState<MarketplaceListing | null>(null);

    const [createOpen, setCreateOpen] = useState(false);
    const [title, setTitle] = useState("");
    const [description, setDescription] = useState("");
    const [isFree, setIsFree] = useState(false);
    const [priceInr, setPriceInr] = useState("");
    const [cat, setCat] = useState(CATEGORIES[0]);
    const [condition, setCondition] = useState("Good");
    const [imageFile, setImageFile] = useState<File | null>(null);
    const [err, setErr] = useState<string | null>(null);
    const [busy, setBusy] = useState(false);

    const q = search.trim().toLowerCase();
    const visible = listings.filter(item => {
        if (statusFilter === "available" && item.status !== "available") return false;
        if (statusFilter === "mine" && item.seller_id !== user.id) return false;
        if (category !== "all" && item.category !== category) return false;
        return !q || `${item.title} ${item.description} ${item.category} ${item.seller_name || ""}`.toLowerCase().includes(q);
    });

    const handleCreate = async (e: React.FormEvent) => {
        e.preventDefault();
        setErr(null);
        setBusy(true);
        const fd = new FormData();
        fd.append("title", title.trim());
        fd.append("description", description.trim());
        fd.append("isFree", String(isFree));
        fd.append("priceInr", isFree ? "0" : String(Number(priceInr) || 0));
        fd.append("category", cat);
        fd.append("condition", condition);
        if (imageFile) fd.append("listingImage", imageFile);

        const res = await api("/api/marketplace", { method: "POST", body: fd });
        setBusy(false);
        if (!res.ok || !res.data.success) {
            setErr(res.data.message || "Could not create listing.");
            return;
        }
        setTitle("");
        setDescription("");
        setPriceInr("");
        setIsFree(false);
        setImageFile(null);
        setCreateOpen(false);
        toast("Marketplace listing published.", "success");
        onRefresh();
    };

    const handleToggleSold = async (item: MarketplaceListing) => {
        const nextStatus = item.status === "sold" ? "available" : "sold";
        const res = await api(`/api/marketplace/${item.id}`, {
            method: "PATCH",
            body: { status: nextStatus }
        });
        if (res.ok && res.data.success) {
            toast(nextStatus === "sold" ? "Marked as sold." : "Marked as available.", "success");
            setSelected(prev => (prev && prev.id === item.id ? { ...prev, status: nextStatus } : prev));
            onRefresh();
        }
    };

    const handleDelete = async (item: MarketplaceListing) => {
        const res = await api(`/api/marketplace/${item.id}`, { method: "DELETE" });
        if (res.ok) {
            toast("Listing removed.", "info");
            setSelected(null);
            onRefresh();
        }
    };

    return (
        <div className="flex flex-col gap-4">
            <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                    <h1 className="text-2xl font-extrabold tracking-[-0.02em] text-ink m-0">Student Marketplace</h1>
                    <p className="text-sm text-ink-2 mt-0.5 mb-0">
                        Buy, sell, or give away books, calculators, and campus essentials offline on campus.
                    </p>
                </div>
                <button
                    type="button"
                    onClick={() => setCreateOpen(true)}
                    className="btn-press inline-flex items-center gap-1.5 min-h-[38px] px-4 rounded-xl bg-cobalt text-xs font-semibold text-surface hover:bg-cobalt-hover cursor-pointer"
                >
                    <Plus size={15} weight="bold" /> Post Listing
                </button>
            </div>

            <div className="flex flex-col gap-2.5">
                <div className="flex flex-wrap gap-2">
                    <input
                        type="search"
                        value={search}
                        onChange={e => setSearch(e.target.value)}
                        placeholder="Search textbooks, calculators, lab coats..."
                        aria-label="Search marketplace"
                        className="flex-1 min-w-[200px] min-h-[40px] px-3.5 rounded-xl border border-rule bg-surface text-sm text-ink"
                    />
                    <select
                        value={category}
                        onChange={e => setCategory(e.target.value)}
                        aria-label="Filter by category"
                        className="min-h-[40px] px-3 rounded-xl border border-rule bg-surface text-sm text-ink"
                    >
                        <option value="all">All Categories</option>
                        {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                    </select>
                </div>

                <div className="flex flex-wrap gap-1.5">
                    {(
                        [
                            { id: "available", label: "Available" },
                            { id: "all", label: "All Listings" },
                            { id: "mine", label: "My Listings" }
                        ] as const
                    ).map(f => (
                        <button
                            key={f.id}
                            type="button"
                            onClick={() => setStatusFilter(f.id)}
                            className={`btn-press min-h-[32px] px-3 rounded-xl text-xs font-semibold border cursor-pointer ${
                                statusFilter === f.id
                                    ? "bg-cobalt border-cobalt text-surface"
                                    : "bg-surface border-rule text-ink-2 hover:text-ink"
                            }`}
                        >
                            {f.label}
                        </button>
                    ))}
                </div>
            </div>

            {visible.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    {visible.map(item => (
                        <article
                            key={item.id}
                            className="bg-surface rounded-2xl border border-rule shadow-card overflow-hidden flex flex-col justify-between"
                        >
                            <button
                                type="button"
                                onClick={() => setSelected(item)}
                                className="text-left bg-transparent border-0 p-0 cursor-pointer flex flex-col flex-1"
                            >
                                <div className="h-40 w-full bg-field relative overflow-hidden">
                                    {item.image_url ? (
                                        <img src={item.image_url} alt={item.title} className="w-full h-full object-cover" loading="lazy" />
                                    ) : (
                                        <div className="w-full h-full flex items-center justify-center text-ink-muted">
                                            <ShoppingBag size={36} />
                                        </div>
                                    )}
                                    <span className="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-lg bg-surface/94 text-xs font-extrabold text-ink shadow-xs tabular-nums">
                                        {item.is_free || item.price_inr === 0 ? "Free" : `₹${item.price_inr}`}
                                    </span>
                                    {item.status === "sold" && (
                                        <span className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-lg bg-ink/85 text-surface text-[11px] font-bold">
                                            Sold
                                        </span>
                                    )}
                                </div>
                                <div className="p-4 flex-1">
                                    <div className="flex items-center gap-1.5 mb-1">
                                        <Badge tone="neutral">{item.category}</Badge>
                                        <span className="text-[11px] text-ink-muted">{item.condition}</span>
                                    </div>
                                    <h2 className="text-base font-bold text-ink m-0 line-clamp-1">{item.title}</h2>
                                    <p className="text-xs text-ink-2 mt-1 mb-0 line-clamp-2">{item.description}</p>
                                </div>
                            </button>

                            <div className="px-4 py-3 border-t border-rule flex items-center justify-between gap-2">
                                <button
                                    type="button"
                                    onClick={() => onOpenProfile(item.seller_id)}
                                    className="flex items-center gap-2 bg-transparent border-0 p-0 cursor-pointer min-w-0"
                                >
                                    <Avatar name={item.seller_name} src={item.seller_picture} size="xs" />
                                    <span className="text-xs font-semibold text-ink truncate">{item.seller_name || "Student"}</span>
                                </button>
                                {item.seller_id === user.id ? (
                                    <button
                                        type="button"
                                        onClick={() => handleToggleSold(item)}
                                        className="btn-press min-h-[30px] px-2.5 rounded-lg border border-rule-strong bg-field text-[11px] font-semibold text-ink cursor-pointer"
                                    >
                                        {item.status === "sold" ? "Relist" : "Mark Sold"}
                                    </button>
                                ) : (
                                    <button
                                        type="button"
                                        disabled={item.status === "sold"}
                                        onClick={() => onMessageSeller(item.seller_id)}
                                        className="btn-press inline-flex items-center gap-1 min-h-[30px] px-3 rounded-lg bg-cobalt text-[11px] font-semibold text-surface disabled:opacity-45 cursor-pointer"
                                    >
                                        <ChatCircleDots size={13} /> Message
                                    </button>
                                )}
                            </div>
                        </article>
                    ))}
                </div>
            ) : (
                <div className="bg-surface border border-dashed border-rule-strong rounded-2xl p-10 text-center">
                    <Tag size={32} className="text-ink-muted mx-auto mb-2" />
                    <h2 className="text-base font-bold text-ink m-0">No marketplace listings found</h2>
                    <p className="text-xs text-ink-2 mt-1 mb-0">Post a textbook, calculator, or gadget for fellow JIS students.</p>
                </div>
            )}

            {/* LISTING DETAIL MODAL */}
            <ModalDialog
                open={Boolean(selected)}
                onOpenChange={o => { if (!o) setSelected(null); }}
                title={selected?.title || "Listing"}
            >
                {selected && (
                    <div className="flex flex-col gap-3.5">
                        {selected.image_url && (
                            <img src={selected.image_url} alt={selected.title} className="w-full max-h-64 object-cover rounded-xl border border-rule" />
                        )}
                        <div className="flex items-center justify-between flex-wrap gap-2">
                            <strong className="text-xl font-extrabold text-cobalt tabular-nums">
                                {selected.is_free || selected.price_inr === 0 ? "Free" : `₹${selected.price_inr}`}
                            </strong>
                            <div className="flex items-center gap-1.5">
                                <Badge tone="neutral">{selected.category}</Badge>
                                <Badge tone={selected.status === "sold" ? "crimson" : "forest"}>
                                    {selected.status === "sold" ? "Sold" : "Available"}
                                </Badge>
                            </div>
                        </div>
                        <p className="text-sm text-ink-2 m-0 leading-relaxed whitespace-pre-wrap">{selected.description}</p>
                        <div className="text-xs text-ink-muted">
                            Condition: <strong className="text-ink">{selected.condition}</strong> · Posted {formatRelativeTime(selected.created_at)} · Offline campus exchange only.
                        </div>
                        <div className="pt-3 border-t border-rule flex flex-wrap items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-ink">Seller: {selected.seller_name || "JIS Student"}</span>
                            <div className="flex items-center gap-2">
                                {selected.seller_id === user.id || user.isAdmin ? (
                                    <>
                                        <button
                                            type="button"
                                            onClick={() => handleToggleSold(selected)}
                                            className="btn-press inline-flex items-center gap-1 min-h-[36px] px-3 rounded-xl border border-rule-strong bg-surface text-xs font-semibold text-ink cursor-pointer"
                                        >
                                            <CheckCircle size={14} /> {selected.status === "sold" ? "Mark Available" : "Mark Sold"}
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => handleDelete(selected)}
                                            className="btn-press inline-flex items-center gap-1 min-h-[36px] px-3 rounded-xl bg-crimson-soft text-xs font-semibold text-crimson cursor-pointer"
                                        >
                                            <Trash size={14} /> Delete
                                        </button>
                                    </>
                                ) : (
                                    <button
                                        type="button"
                                        disabled={selected.status === "sold"}
                                        onClick={() => {
                                            const sid = selected.seller_id;
                                            setSelected(null);
                                            onMessageSeller(sid);
                                        }}
                                        className="btn-press inline-flex items-center gap-1.5 min-h-[38px] px-4 rounded-xl bg-cobalt text-xs font-semibold text-surface hover:bg-cobalt-hover disabled:opacity-50 cursor-pointer"
                                    >
                                        <ChatCircleDots size={15} /> Contact Seller via Message
                                    </button>
                                )}
                            </div>
                        </div>
                    </div>
                )}
            </ModalDialog>

            {/* CREATE LISTING MODAL */}
            <ModalDialog
                open={createOpen}
                onOpenChange={setCreateOpen}
                title="Post Marketplace Item"
                description="Arrange exchanges in person on campus. No online payments."
            >
                <form onSubmit={handleCreate} className="flex flex-col gap-3.5">
                    <div>
                        <label htmlFor="mkTitle" className="block text-xs font-bold text-ink mb-1">Item Title</label>
                        <input id="mkTitle" required maxLength={100} value={title} onChange={e => setTitle(e.target.value)} placeholder="e.g., Cormen Introduction to Algorithms (3rd Ed)" className="w-full min-h-[40px] px-3 rounded-xl border border-rule-strong bg-surface text-sm" />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                            <label htmlFor="mkCat" className="block text-xs font-bold text-ink mb-1">Category</label>
                            <select id="mkCat" value={cat} onChange={e => setCat(e.target.value)} className="w-full min-h-[40px] px-3 rounded-xl border border-rule-strong bg-surface text-sm">
                                {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                            </select>
                        </div>
                        <div>
                            <label htmlFor="mkCond" className="block text-xs font-bold text-ink mb-1">Condition</label>
                            <select id="mkCond" value={condition} onChange={e => setCondition(e.target.value)} className="w-full min-h-[40px] px-3 rounded-xl border border-rule-strong bg-surface text-sm">
                                <option value="Like New">Like New</option>
                                <option value="Good">Good</option>
                                <option value="Used">Used</option>
                            </select>
                        </div>
                    </div>
                    <div className="flex items-center gap-3 flex-wrap">
                        <label className="inline-flex items-center gap-2 text-xs font-semibold text-ink cursor-pointer">
                            <input type="checkbox" checked={isFree} onChange={e => setIsFree(e.target.checked)} className="w-4 h-4 accent-cobalt" />
                            <span>Give away for Free</span>
                        </label>
                        {!isFree && (
                            <div className="flex-1 min-w-[140px]">
                                <label htmlFor="mkPrice" className="sr-only">Price in INR</label>
                                <input id="mkPrice" type="number" min={0} max={500000} required={!isFree} value={priceInr} onChange={e => setPriceInr(e.target.value)} placeholder="Price in ₹ (e.g., 450)" className="w-full min-h-[38px] px-3 rounded-xl border border-rule-strong bg-surface text-sm" />
                            </div>
                        )}
                    </div>
                    <div>
                        <label htmlFor="mkDesc" className="block text-xs font-bold text-ink mb-1">Description</label>
                        <textarea id="mkDesc" required maxLength={600} rows={3} value={description} onChange={e => setDescription(e.target.value)} placeholder="Mention edition, meetup spot on campus, or included accessories..." className="w-full p-3 rounded-xl border border-rule-strong bg-surface text-sm" />
                    </div>
                    <div>
                        <label className="block text-xs font-bold text-ink mb-1">Photo (optional, max 5 MiB)</label>
                        <input type="file" accept="image/jpeg,image/png,image/webp" onChange={e => setImageFile(e.target.files?.[0] || null)} className="w-full text-xs text-ink-2" />
                    </div>
                    {err && <div className="rounded-xl border border-crimson/35 bg-crimson-soft px-3 py-2 text-xs text-crimson">{err}</div>}
                    <div className="flex justify-end gap-2 pt-2">
                        <button type="button" onClick={() => setCreateOpen(false)} className="btn-press min-h-[38px] px-4 rounded-xl border border-rule-strong text-xs font-semibold cursor-pointer">Cancel</button>
                        <button type="submit" disabled={busy} className="btn-press min-h-[38px] px-5 rounded-xl bg-cobalt text-xs font-semibold text-surface cursor-pointer">{busy ? "Posting..." : "Publish Listing"}</button>
                    </div>
                </form>
            </ModalDialog>
        </div>
    );
}
