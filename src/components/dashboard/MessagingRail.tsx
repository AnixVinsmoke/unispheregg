import React, { useEffect, useState } from "react";
import { CheckCheck, MessageSquarePlus, PlusCircle, Search, Users } from "lucide-react";
import { apiJson, formatChatTime, getTwoLetterInitials } from "../../lib/api";
import type { Conversation, GlobalSearchResult, PersonSummary, User } from "../../lib/types";
import { Avatar, ModalDialog, useToast } from "../ui";

const GROUP_COLORS = ["#5849E8", "#0F766E", "#D97706", "#DC2626", "#2563EB", "#7C3AED"];

interface Props {
    user: User;
    conversations: Conversation[];
    activeConversationId: number | null;
    friends: PersonSummary[];
    onSelectConversation: (conv: Conversation) => void;
    onOpenAllMessages?: () => void;
    onConversationCreated: (conv: Conversation) => void;
}

export function MessagingRail({
    user,
    conversations,
    activeConversationId,
    friends,
    onSelectConversation,
    onOpenAllMessages,
    onConversationCreated
}: Props) {
    const { toast } = useToast();
    const [search, setSearch] = useState("");
    const [groupModalOpen, setGroupModalOpen] = useState(false);
    const [startDmOpen, setStartDmOpen] = useState(false);

    const [groupName, setGroupName] = useState("");
    const [groupColor, setGroupColor] = useState(GROUP_COLORS[0]);
    const [selectedMemberIds, setSelectedMemberIds] = useState<number[]>([]);
    const [groupBusy, setGroupBusy] = useState(false);

    const [dmSearch, setDmSearch] = useState("");
    const [dmHits, setDmHits] = useState<GlobalSearchResult["people"]>([]);

    useEffect(() => {
        const q = dmSearch.trim();
        if (q.length < 2) {
            setDmHits([]);
            return;
        }
        const t = window.setTimeout(async () => {
            try {
                const res = await apiJson<GlobalSearchResult>(`/api/search?q=${encodeURIComponent(q)}`);
                setDmHits((res.people || []).filter(p => p.id !== user.id));
            } catch {
                setDmHits([]);
            }
        }, 180);
        return () => window.clearTimeout(t);
    }, [dmSearch, user.id]);

    const filtered = conversations.filter(c => {
        const q = search.trim().toLowerCase();
        if (!q) return true;
        const label = c.kind === "group" ? (c.name || "") : (c.peer?.full_name || "");
        return label.toLowerCase().includes(q) || (c.last_message?.body || "").toLowerCase().includes(q);
    });

    const dms = filtered.filter(c => c.kind === "direct");
    const groups = filtered.filter(c => c.kind === "group");

    const startDirectMessage = async (targetUserId: number) => {
        try {
            const res = await apiJson<{ conversation: Conversation }>("/api/conversations/dm", {
                method: "POST",
                body: { userId: targetUserId }
            });
            setStartDmOpen(false);
            setDmSearch("");
            onConversationCreated(res.conversation);
        } catch (err) {
            toast((err as Error).message || "Could not start chat.", "error");
        }
    };

    const handleCreateGroup = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!groupName.trim()) return;
        setGroupBusy(true);
        try {
            const res = await apiJson<{ conversation: Conversation }>("/api/conversations/group", {
                method: "POST",
                body: {
                    name: groupName.trim(),
                    avatarColor: groupColor,
                    memberIds: selectedMemberIds
                }
            });
            toast("Group chat created!", "success");
            setGroupModalOpen(false);
            setGroupName("");
            setSelectedMemberIds([]);
            onConversationCreated(res.conversation);
        } catch (err) {
            toast((err as Error).message || "Could not create group.", "error");
        } finally {
            setGroupBusy(false);
        }
    };

    const toggleMember = (id: number) => {
        setSelectedMemberIds(prev => (prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]));
    };

    const renderRow = (c: Conversation) => {
        const active = c.id === activeConversationId;
        const title = c.kind === "group" ? (c.name || "Group") : (c.peer?.full_name || "JIS Student");
        return (
            <button
                key={c.id}
                type="button"
                onClick={() => onSelectConversation(c)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left transition-colors cursor-pointer ${
                    active
                        ? "bg-[var(--accent-soft)] text-[var(--accent-ink)]"
                        : "hover:bg-[var(--bg-subtle)] text-[var(--ink-primary)]"
                }`}
            >
                {c.kind === "group" ? (
                    <span
                        className="w-10 h-10 rounded-full flex items-center justify-center text-white text-xs font-bold shrink-0"
                        style={{ backgroundColor: c.avatar_color || "#5849E8" }}
                    >
                        {getTwoLetterInitials(c.name || "GR")}
                    </span>
                ) : (
                    <div className="relative shrink-0">
                        <Avatar src={c.peer?.profile_picture} name={c.peer?.full_name} size="md" />
                        {c.peer?.is_online && (
                            <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-[var(--bg-surface)]" />
                        )}
                    </div>
                )}

                <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                        <span className="text-[13.5px] font-semibold truncate">{title}</span>
                        {c.last_message?.created_at && (
                            <span className="text-[11px] text-[var(--ink-muted)] shrink-0 tabular-nums">
                                {formatChatTime(c.last_message.created_at)}
                            </span>
                        )}
                    </div>
                    <div className="flex items-center justify-between gap-2 mt-0.5">
                        <p className="text-xs text-[var(--ink-muted)] m-0 truncate flex items-center gap-1">
                            {c.last_message?.sender_id === user.id && <CheckCheck size={12} className="shrink-0 text-[var(--accent-primary)]" />}
                            <span className="truncate">{c.last_message?.body || "No messages yet"}</span>
                        </p>
                        {c.unread_count > 0 && (
                            <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-[var(--accent-primary)] text-white text-[10px] font-bold flex items-center justify-center shrink-0 tabular-nums">
                                {c.unread_count}
                            </span>
                        )}
                    </div>
                </div>
            </button>
        );
    };

    return (
        <div className="flex flex-col h-full gap-3">
            <div className="relative">
                <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--ink-muted)]" />
                <input
                    type="text"
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                    placeholder="Search messages or groups…"
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)]/60 pl-9 pr-3 py-2 text-xs text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:outline-none focus:border-[var(--accent-primary)]"
                />
            </div>

            <div className="flex items-center gap-2">
                <button
                    type="button"
                    onClick={() => setStartDmOpen(true)}
                    className="btn-press flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-xl bg-[var(--accent-soft)] text-[var(--accent-ink)] text-xs font-semibold cursor-pointer"
                >
                    <MessageSquarePlus size={14} /> New Chat
                </button>
                <button
                    type="button"
                    onClick={() => setGroupModalOpen(true)}
                    className="btn-press flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-xl border border-[var(--border-subtle)] text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)] text-xs font-semibold cursor-pointer"
                >
                    <PlusCircle size={14} /> New Group
                </button>
            </div>

            <div className="flex-1 overflow-y-auto space-y-4 pr-0.5">
                <div>
                    <div className="flex items-center justify-between px-1 mb-1.5">
                        <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                            Direct Messages
                        </span>
                        {onOpenAllMessages && (
                            <button
                                type="button"
                                onClick={onOpenAllMessages}
                                className="text-[11px] font-medium text-[var(--accent-ink)] hover:underline cursor-pointer"
                            >
                                Full view
                            </button>
                        )}
                    </div>
                    {dms.length === 0 ? (
                        <p className="text-xs text-[var(--ink-muted)] px-2 py-3 m-0">No direct conversations yet.</p>
                    ) : (
                        <div className="space-y-0.5">{dms.map(renderRow)}</div>
                    )}
                </div>

                <div>
                    <div className="flex items-center justify-between px-1 mb-1.5">
                        <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                            Study & Chat Groups
                        </span>
                        <span className="text-[11px] text-[var(--ink-muted)] tabular-nums">{groups.length}</span>
                    </div>
                    {groups.length === 0 ? (
                        <p className="text-xs text-[var(--ink-muted)] px-2 py-3 m-0">No groups yet.</p>
                    ) : (
                        <div className="space-y-0.5">{groups.map(renderRow)}</div>
                    )}
                </div>
            </div>

            {/* Start DM Modal */}
            <ModalDialog
                open={startDmOpen}
                onOpenChange={setStartDmOpen}
                title="Start a Direct Chat"
                description="Pick a friend or search any approved JIS student."
                maxWidth="max-w-[440px]"
            >
                <div className="space-y-3">
                    <input
                        type="text"
                        value={dmSearch}
                        onChange={e => setDmSearch(e.target.value)}
                        placeholder="Search student name or department…"
                        className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)]/50 px-3.5 py-2 text-sm text-[var(--ink-primary)]"
                    />
                    <div className="max-h-[280px] overflow-y-auto space-y-1.5">
                        {(dmSearch.trim().length >= 2 ? dmHits : friends).map(p => (
                            <button
                                key={p.id}
                                type="button"
                                onClick={() => startDirectMessage(p.id)}
                                className="w-full flex items-center gap-3 p-2.5 rounded-xl hover:bg-[var(--bg-subtle)] text-left cursor-pointer"
                            >
                                <Avatar src={p.profile_picture} name={p.full_name} size="sm" />
                                <div className="min-w-0">
                                    <p className="text-sm font-semibold text-[var(--ink-primary)] m-0 truncate">{p.full_name}</p>
                                    <p className="text-xs text-[var(--ink-muted)] m-0 truncate">{p.department || p.course || "JIS Student"}</p>
                                </div>
                            </button>
                        ))}
                        {dmSearch.trim().length < 2 && friends.length === 0 && (
                            <p className="text-xs text-[var(--ink-muted)] text-center py-4 m-0">
                                Type a student's name above to start chatting.
                            </p>
                        )}
                    </div>
                </div>
            </ModalDialog>

            {/* Create Group Modal */}
            <ModalDialog
                open={groupModalOpen}
                onOpenChange={setGroupModalOpen}
                title="Create a Chat Group"
                description="Start a quick group chat with classmates (separate from formal Clubs)."
                maxWidth="max-w-[460px]"
            >
                <form onSubmit={handleCreateGroup} className="space-y-4">
                    <div>
                        <label className="block text-xs font-semibold text-[var(--ink-secondary)] mb-1">Group Name</label>
                        <input
                            type="text"
                            required
                            value={groupName}
                            onChange={e => setGroupName(e.target.value)}
                            placeholder="e.g. CSE 5th Sem Lab Prep"
                            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)]/50 px-3.5 py-2 text-sm text-[var(--ink-primary)]"
                        />
                    </div>
                    <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold text-[var(--ink-secondary)]">Color:</span>
                        {GROUP_COLORS.map(c => (
                            <button
                                key={c}
                                type="button"
                                onClick={() => setGroupColor(c)}
                                className={`w-6 h-6 rounded-full cursor-pointer ${groupColor === c ? "ring-2 ring-offset-2 ring-[var(--ink-primary)]" : ""}`}
                                style={{ backgroundColor: c }}
                            />
                        ))}
                    </div>
                    <div>
                        <span className="block text-xs font-semibold text-[var(--ink-secondary)] mb-1.5">
                            Add Friends ({selectedMemberIds.length} selected)
                        </span>
                        <div className="max-h-[180px] overflow-y-auto space-y-1 border border-[var(--border-subtle)] rounded-xl p-2">
                            {friends.length === 0 ? (
                                <p className="text-xs text-[var(--ink-muted)] text-center py-3 m-0 flex items-center justify-center gap-1.5">
                                    <Users size={14} /> Connect with friends first or invite members later.
                                </p>
                            ) : (
                                friends.map(f => (
                                    <label key={f.id} className="flex items-center gap-2.5 p-1.5 rounded-lg hover:bg-[var(--bg-subtle)] cursor-pointer">
                                        <input
                                            type="checkbox"
                                            checked={selectedMemberIds.includes(f.id)}
                                            onChange={() => toggleMember(f.id)}
                                            className="accent-[var(--accent-primary)]"
                                        />
                                        <Avatar src={f.profile_picture} name={f.full_name} size="xs" />
                                        <span className="text-xs font-medium text-[var(--ink-primary)] truncate">{f.full_name}</span>
                                    </label>
                                ))
                            )}
                        </div>
                    </div>
                    <div className="flex justify-end gap-2">
                        <button
                            type="button"
                            onClick={() => setGroupModalOpen(false)}
                            className="px-4 py-2 rounded-xl border border-[var(--border-subtle)] text-xs font-semibold text-[var(--ink-secondary)] cursor-pointer"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={groupBusy}
                            className="px-4 py-2 rounded-xl bg-[var(--accent-primary)] text-white text-xs font-semibold disabled:opacity-60 cursor-pointer"
                        >
                            {groupBusy ? "Creating…" : "Create Group"}
                        </button>
                    </div>
                </form>
            </ModalDialog>
        </div>
    );
}
