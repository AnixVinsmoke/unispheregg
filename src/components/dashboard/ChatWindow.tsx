import React, { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, LogOut, RefreshCw, Send, Trash2, UserPlus, Users, X } from "lucide-react";
import { apiJson, formatChatTime, getTwoLetterInitials } from "../../lib/api";
import type { ChatMessage, Conversation, ConversationMember, PersonSummary, User } from "../../lib/types";
import { Avatar, ModalDialog, useToast } from "../ui";

interface Props {
    user: User;
    conversation: Conversation;
    fullScreen?: boolean;
    onClose: () => void;
    onOpenProfile: (userId: number) => void;
    onRefreshConversations: () => void;
    onLeftGroup: (convId: number) => void;
}

export function ChatWindow({
    user,
    conversation,
    fullScreen = false,
    onClose,
    onOpenProfile,
    onRefreshConversations,
    onLeftGroup
}: Props) {
    const { toast } = useToast();
    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [members, setMembers] = useState<ConversationMember[]>([]);
    const [hasMore, setHasMore] = useState(false);
    const [loadingOlder, setLoadingOlder] = useState(false);
    const [loading, setLoading] = useState(true);
    const [draft, setDraft] = useState("");
    const [sending, setSending] = useState(false);
    const [membersOpen, setMembersOpen] = useState(false);
    const [friends, setFriends] = useState<PersonSummary[]>([]);
    const bottomRef = useRef<HTMLDivElement | null>(null);
    const messageListRef = useRef<HTMLDivElement | null>(null);
    const latestId = useRef(0);
    const refreshing = useRef(false);

    const loadMessages = useCallback(async (background = false) => {
        if (refreshing.current) return;
        refreshing.current = true;
        if (!background) setLoading(true);
        try {
            const data = await apiJson<{
                messages: ChatMessage[];
                members: ConversationMember[];
                hasMore: boolean;
            }>(`/api/conversations/${conversation.id}/messages`);
            const received = data.messages || [];
            const newest = received.at(-1)?.id || 0;
            const hasNew = newest > latestId.current;
            const list = messageListRef.current;
            const atBottom = !list || list.scrollHeight - list.scrollTop - list.clientHeight < 100;
            setMessages(prev => {
                const merged = new Map(prev.map(message => [message.id, message]));
                received.forEach(message => merged.set(message.id, message));
                return [...merged.values()].sort((a, b) => a.id - b.id);
            });
            setMembers(data.members || []);
            if (!background) setHasMore(Boolean(data.hasMore));
            if (hasNew || !background) {
                await apiJson(`/api/conversations/${conversation.id}/read`, {
                    method: "POST",
                    body: { lastMessageId: newest }
                });
                latestId.current = Math.max(latestId.current, newest);
                onRefreshConversations();
                if (!background || atBottom) window.setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: "auto" }), 50);
            }
        } catch (err) {
            if (!background) toast((err as Error).message || "Could not load messages.", "error");
        } finally {
            refreshing.current = false;
            if (!background) setLoading(false);
        }
    }, [conversation.id, onRefreshConversations, toast]);

    useEffect(() => {
        loadMessages();
        const timer = window.setInterval(() => {
            if (document.visibilityState === "visible") void loadMessages(true);
        }, 4000);
        const refresh = () => {
            if (document.visibilityState === "visible") void loadMessages(true);
        };
        document.addEventListener("visibilitychange", refresh);
        return () => {
            window.clearInterval(timer);
            document.removeEventListener("visibilitychange", refresh);
        };
    }, [loadMessages]);

    const loadOlder = async () => {
        if (!messages.length || loadingOlder) return;
        setLoadingOlder(true);
        const list = messageListRef.current;
        const previousHeight = list?.scrollHeight || 0;
        try {
            const data = await apiJson<{ messages: ChatMessage[]; hasMore: boolean }>(
                `/api/conversations/${conversation.id}/messages?beforeId=${messages[0].id}`
            );
            setMessages(prev => {
                const merged = new Map(prev.map(message => [message.id, message]));
                data.messages.forEach(message => merged.set(message.id, message));
                return [...merged.values()].sort((a, b) => a.id - b.id);
            });
            setHasMore(data.hasMore);
            requestAnimationFrame(() => {
                if (list) list.scrollTop += list.scrollHeight - previousHeight;
            });
        } catch (err) {
            toast((err as Error).message || "Could not load older messages.", "error");
        } finally {
            setLoadingOlder(false);
        }
    };

    useEffect(() => {
        if (!membersOpen) return;
        apiJson<{ friends: PersonSummary[] }>("/api/friends")
            .then(d => setFriends(d.friends || []))
            .catch(() => {});
    }, [membersOpen]);

    const handleSend = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!draft.trim() || sending) return;
        setSending(true);
        try {
            const res = await apiJson<{ message: ChatMessage }>(`/api/conversations/${conversation.id}/messages`, {
                method: "POST",
                body: { body: draft.trim() }
            });
            setMessages(prev => prev.some(message => message.id === res.message.id) ? prev : [...prev, res.message]);
            setDraft("");
            onRefreshConversations();
            window.setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: "smooth" }), 30);
        } catch (err) {
            toast((err as Error).message || "Could not send message.", "error");
        } finally {
            setSending(false);
        }
    };

    const handleAddMember = async (memberId: number) => {
        try {
            await apiJson(`/api/conversations/${conversation.id}/members`, {
                method: "POST",
                body: { userId: memberId }
            });
            toast("Member added.", "success");
            loadMessages();
        } catch (err) {
            toast((err as Error).message || "Could not add member.", "error");
        }
    };

    const handleLeaveOrDelete = async () => {
        try {
            await apiJson(`/api/conversations/${conversation.id}/members/${user.id}`, { method: "DELETE" });
            onLeftGroup(conversation.id);
        } catch (err) {
            toast((err as Error).message || "Could not leave group.", "error");
        }
    };

    const title = conversation.kind === "group"
        ? (conversation.name || "Group")
        : (conversation.peer?.full_name || "JIS Student");

    const subtitle = conversation.kind === "group"
        ? `${members.length} members`
        : (conversation.peer?.is_online ? "Online" : (conversation.peer?.department || "JIS University"));

    return (
        <div className={`flex flex-col bg-[var(--bg-surface)] ${fullScreen ? "h-full" : "h-[540px]"}`}>
            {/* Header */}
            <div className="px-4 py-3 border-b border-[var(--border-subtle)] flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Back to conversations"
                        className="p-1.5 rounded-lg text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
                    >
                        <ArrowLeft size={16} />
                    </button>
                    {conversation.kind === "group" ? (
                        <span
                            className="w-9 h-9 rounded-full flex items-center justify-center text-white text-xs font-bold shrink-0"
                            style={{ backgroundColor: conversation.avatar_color || "#5849E8" }}
                        >
                            {getTwoLetterInitials(conversation.name || "GR")}
                        </span>
                    ) : (
                        <button
                            type="button"
                            onClick={() => conversation.peer && onOpenProfile(conversation.peer.id)}
                            className="cursor-pointer shrink-0"
                        >
                            <Avatar src={conversation.peer?.profile_picture} name={conversation.peer?.full_name} size="sm" />
                        </button>
                    )}
                    <div className="min-w-0">
                        <p className="text-sm font-semibold text-[var(--ink-primary)] m-0 truncate">{title}</p>
                        <p className="text-[11px] text-[var(--ink-muted)] m-0 truncate">{subtitle}</p>
                    </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                    <button
                        type="button"
                        onClick={() => void loadMessages()}
                        aria-label="Refresh messages"
                        className="p-2 rounded-lg text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
                    >
                        <RefreshCw size={15} />
                    </button>
                    {conversation.kind === "group" && (
                        <button
                            type="button"
                            onClick={() => setMembersOpen(true)}
                            aria-label="Group members"
                            className="p-2 rounded-lg text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
                        >
                            <Users size={15} />
                        </button>
                    )}
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close chat"
                        className="p-2 rounded-lg text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)] cursor-pointer hidden sm:inline-flex"
                    >
                        <X size={15} />
                    </button>
                </div>
            </div>

            {/* Messages */}
            <div ref={messageListRef} className="flex-1 overflow-y-auto p-4 space-y-3">
                {loading ? (
                    <p className="text-xs text-[var(--ink-muted)] text-center py-8">Loading conversation…</p>
                ) : messages.length === 0 ? (
                    <p className="text-xs text-[var(--ink-muted)] text-center py-10">
                        Say hello to start the conversation.
                    </p>
                ) : (
                    <>
                        {hasMore && (
                            <button type="button" disabled={loadingOlder} onClick={loadOlder}
                                className="block mx-auto text-xs font-semibold text-[var(--ink-secondary)] hover:underline disabled:opacity-50">
                                {loadingOlder ? "Loading…" : "Load older messages"}
                            </button>
                        )}
                        {messages.map(m => {
                            const mine = m.sender_id === user.id;
                            return (
                                <div key={m.id} className={`flex items-end gap-2 ${mine ? "flex-row-reverse" : ""}`}>
                                    {!mine && <Avatar src={m.sender_picture} name={m.sender_name} size="xs" />}
                                    <div
                                        className={`max-w-[78%] rounded-2xl px-3.5 py-2 text-[13.5px] ${
                                            mine
                                                ? "bg-[var(--accent-primary)] text-white"
                                                : "bg-[var(--bg-subtle)] text-[var(--ink-primary)]"
                                        }`}
                                    >
                                        {conversation.kind === "group" && !mine && (
                                            <p className="text-[11px] font-semibold text-[var(--ink-secondary)] m-0 mb-0.5">
                                                {m.sender_name}
                                            </p>
                                        )}
                                        <p className="m-0 whitespace-pre-wrap break-words">{m.body}</p>
                                        <p className={`text-[10px] m-0 mt-1 ${mine ? "text-white/75" : "text-[var(--ink-muted)]"}`}>
                                            {formatChatTime(m.created_at)}
                                        </p>
                                    </div>
                                </div>
                            );
                        })}
                        <div ref={bottomRef} />
                    </>
                )}
            </div>

            {/* Composer */}
            <form onSubmit={handleSend} className="p-3 border-t border-[var(--border-subtle)] flex items-center gap-2">
                <input
                    type="text"
                    value={draft}
                    onChange={e => setDraft(e.target.value)}
                    placeholder="Write a message…"
                    className="flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)]/60 px-3.5 py-2 text-sm text-[var(--ink-primary)] focus:outline-none focus:border-[var(--accent-primary)]"
                />
                <button
                    type="submit"
                    disabled={sending || !draft.trim()}
                    aria-label="Send message"
                    className="btn-press w-10 h-10 rounded-xl bg-[var(--accent-primary)] text-white inline-flex items-center justify-center disabled:opacity-50 cursor-pointer"
                >
                    <Send size={15} />
                </button>
            </form>

            {/* Group Members Modal */}
            <ModalDialog
                open={membersOpen}
                onOpenChange={setMembersOpen}
                title={`${title} · Members`}
                maxWidth="max-w-[440px]"
            >
                <div className="space-y-4">
                    <div className="space-y-2 max-h-[200px] overflow-y-auto">
                        {members.map(m => (
                            <div key={m.id} className="flex items-center justify-between gap-2">
                                <div className="flex items-center gap-2.5 min-w-0">
                                    <Avatar src={m.profile_picture} name={m.full_name} size="xs" />
                                    <span className="text-xs font-semibold text-[var(--ink-primary)] truncate">{m.full_name}</span>
                                </div>
                                <span className="text-[11px] text-[var(--ink-muted)] capitalize">{m.role}</span>
                            </div>
                        ))}
                    </div>

                    {friends.some(f => !members.some(m => m.id === f.id)) && (
                        <div className="pt-3 border-t border-[var(--border-subtle)] space-y-2">
                            <p className="text-xs font-semibold text-[var(--ink-secondary)] m-0">Add friends to group</p>
                            <div className="max-h-[140px] overflow-y-auto space-y-1">
                                {friends
                                    .filter(f => !members.some(m => m.id === f.id))
                                    .map(f => (
                                        <div key={f.id} className="flex items-center justify-between gap-2 py-1">
                                            <span className="text-xs text-[var(--ink-primary)] truncate">{f.full_name}</span>
                                            <button
                                                type="button"
                                                onClick={() => handleAddMember(f.id)}
                                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[var(--accent-soft)] text-[var(--accent-ink)] text-[11px] font-semibold cursor-pointer"
                                            >
                                                <UserPlus size={12} /> Add
                                            </button>
                                        </div>
                                    ))}
                            </div>
                        </div>
                    )}

                    <div className="flex justify-between pt-3 border-t border-[var(--border-subtle)]">
                        <button
                            type="button"
                            onClick={handleLeaveOrDelete}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-red-500/30 text-xs font-semibold text-red-500 hover:bg-red-500/10 cursor-pointer"
                        >
                            {conversation.my_role === "owner" ? <Trash2 size={13} /> : <LogOut size={13} />}
                            {conversation.my_role === "owner" ? "Leave / End" : "Leave Group"}
                        </button>
                        <button
                            type="button"
                            onClick={() => setMembersOpen(false)}
                            className="px-4 py-1.5 rounded-xl bg-[var(--bg-subtle)] text-xs font-semibold text-[var(--ink-primary)] cursor-pointer"
                        >
                            Done
                        </button>
                    </div>
                </div>
            </ModalDialog>
        </div>
    );
}
