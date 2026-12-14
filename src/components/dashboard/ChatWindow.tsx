import React, { useCallback, useEffect, useRef, useState } from "react";
import {
    ArrowClockwise,
    ArrowLeft,
    PaperPlaneRight,
    SignOut,
    Trash,
    UserPlus,
    Users,
    X
} from "@phosphor-icons/react";
import { api, formatChatTime, getTwoLetterInitials } from "../../lib/api";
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
    const [loading, setLoading] = useState(true);
    const [loadingOlder, setLoadingOlder] = useState(false);
    const [draft, setDraft] = useState("");
    const [sending, setSending] = useState(false);
    const [membersOpen, setMembersOpen] = useState(false);
    const [directory, setDirectory] = useState<PersonSummary[]>([]);

    const scrollRef = useRef<HTMLDivElement | null>(null);
    const isNearBottomRef = useRef(true);
    const convIdRef = useRef(conversation.id);
    convIdRef.current = conversation.id;

    const scrollToBottom = () => {
        const el = scrollRef.current;
        if (el) el.scrollTop = el.scrollHeight;
    };

    const loadLatest = useCallback(async (markRead = true, isInitial = false) => {
        const targetId = conversation.id;
        if (isInitial) setLoading(true);
        const res = await api<{
            messages: ChatMessage[];
            members: ConversationMember[];
            hasMore: boolean;
        }>(`/api/conversations/${targetId}/messages?limit=40`);
        if (convIdRef.current !== targetId) return;
        if (isInitial) setLoading(false);
        if (!res.ok || !res.data.success) return;

        setMembers(res.data.members || []);
        setHasMore(Boolean(res.data.hasMore));
        setMessages(prev => {
            const failedLocals = prev.filter(m => m.failed);
            return [...res.data.messages, ...failedLocals];
        });

        if (isInitial || isNearBottomRef.current) {
            window.requestAnimationFrame(scrollToBottom);
        }

        if (markRead) {
            await api(`/api/conversations/${targetId}/read`, { method: "POST" });
            onRefreshConversations();
        }
    }, [conversation.id, onRefreshConversations]);

    // Initial load + visibility-aware 4s polling (cleanly stopped on unmount/hidden)
    useEffect(() => {
        isNearBottomRef.current = true;
        loadLatest(true, true);

        const interval = window.setInterval(() => {
            if (document.visibilityState === "visible") {
                loadLatest(isNearBottomRef.current, false);
            }
        }, 4000);

        return () => window.clearInterval(interval);
    }, [conversation.id, loadLatest]);

    const handleScroll = () => {
        const el = scrollRef.current;
        if (!el) return;
        isNearBottomRef.current = el.scrollHeight - el.scrollTop - el.clientHeight < 90;
    };

    const handleLoadOlder = async () => {
        if (loadingOlder || !hasMore || messages.length === 0) return;
        const firstReal = messages.find(m => m.id > 0);
        if (!firstReal) return;
        const el = scrollRef.current;
        const prevHeight = el?.scrollHeight || 0;
        const prevTop = el?.scrollTop || 0;

        setLoadingOlder(true);
        const res = await api<{ messages: ChatMessage[]; hasMore: boolean }>(
            `/api/conversations/${conversation.id}/messages?beforeId=${firstReal.id}&limit=40`
        );
        setLoadingOlder(false);
        if (res.ok && res.data.success) {
            setHasMore(Boolean(res.data.hasMore));
            setMessages(prev => [...res.data.messages, ...prev]);
            // Maintain scroll position when older messages prepend
            window.requestAnimationFrame(() => {
                if (el) {
                    const delta = el.scrollHeight - prevHeight;
                    el.scrollTop = prevTop + delta;
                }
            });
        }
    };

    const sendBody = async (bodyText: string, retryTempId?: string) => {
        const trimmed = bodyText.trim();
        if (!trimmed || sending) return;
        const tempId = retryTempId || `tmp-${Date.now()}-${Math.random()}`;
        setSending(true);
        if (!retryTempId) {
            setDraft("");
        } else {
            setMessages(prev => prev.filter(m => m.tempId !== retryTempId));
        }

        const res = await api<{ message: ChatMessage }>(`/api/conversations/${conversation.id}/messages`, {
            method: "POST",
            body: { body: trimmed }
        });
        setSending(false);
        if (!res.ok || !res.data.success) {
            setMessages(prev => [
                ...prev,
                {
                    id: -Date.now(),
                    tempId,
                    conversation_id: conversation.id,
                    sender_id: user.id,
                    sender_name: user.fullName,
                    sender_picture: user.profilePicture,
                    body: trimmed,
                    created_at: new Date().toISOString(),
                    failed: true
                }
            ]);
            toast(res.data.message || "Message failed to send. Tap retry.", "error");
            return;
        }
        setMessages(prev => [...prev, res.data.message]);
        isNearBottomRef.current = true;
        window.requestAnimationFrame(scrollToBottom);
        onRefreshConversations();
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        sendBody(draft);
    };

    const openMembersModal = async () => {
        setMembersOpen(true);
        const res = await api<{ people: PersonSummary[] }>("/api/directory");
        if (res.ok && res.data.success) setDirectory(res.data.people);
    };

    const handleAddMember = async (uid: number) => {
        const res = await api(`/api/conversations/${conversation.id}/members`, {
            method: "POST",
            body: { userId: uid }
        });
        if (res.ok && res.data.success) {
            toast("Member added to group.", "success");
            await loadLatest(false, false);
            onRefreshConversations();
        } else {
            toast(res.data.message || "Could not add member.", "error");
        }
    };

    const handleRemoveMember = async (uid: number) => {
        const res = await api(`/api/conversations/${conversation.id}/members/${uid}`, { method: "DELETE" });
        if (res.ok) {
            if (uid === user.id) {
                setMembersOpen(false);
                onLeftGroup(conversation.id);
                toast("Left chat group.", "info");
            } else {
                toast("Member removed.", "info");
                await loadLatest(false, false);
                onRefreshConversations();
            }
        }
    };

    const containerClass = fullScreen
        ? "flex flex-col h-full bg-surface rounded-2xl border border-rule shadow-card overflow-hidden"
        : "fixed bottom-4 right-4 z-[85] w-[min(370px,calc(100vw-24px))] h-[min(520px,calc(100dvh-96px))] bg-surface rounded-2xl border border-rule shadow-popover flex flex-col overflow-hidden";

    const memberIds = new Set(members.map(m => m.id));
    const addablePeople = directory.filter(p => !memberIds.has(p.id));

    return (
        <div className={containerClass} role="region" aria-label={`Chat with ${conversation.name}`}>
            {/* Chat Header */}
            <div className="px-4 py-3 border-b border-rule flex items-center justify-between gap-2 bg-surface shrink-0">
                <div className="flex items-center gap-2.5 min-w-0">
                    {fullScreen && (
                        <button
                            type="button"
                            aria-label="Back to conversations"
                            onClick={onClose}
                            className="md:hidden btn-press w-8 h-8 rounded-xl inline-flex items-center justify-center text-ink-2 hover:bg-field cursor-pointer"
                        >
                            <ArrowLeft size={18} />
                        </button>
                    )}

                    {conversation.kind === "direct" && conversation.peer ? (
                        <button
                            type="button"
                            onClick={() => onOpenProfile(conversation.peer!.id)}
                            className="flex items-center gap-2.5 text-left bg-transparent border-0 p-0 cursor-pointer min-w-0"
                        >
                            <Avatar
                                name={conversation.name}
                                src={conversation.peer.profile_picture}
                                size="sm"
                                online={conversation.peer.is_online}
                            />
                            <div className="min-w-0">
                                <div className="text-sm font-bold text-ink truncate">{conversation.name}</div>
                                <div className="text-[11px] text-ink-muted truncate">
                                    {conversation.peer.is_online ? "Active now" : conversation.peer.department || "JIS Campus"}
                                </div>
                            </div>
                        </button>
                    ) : (
                        <div className="flex items-center gap-2.5 min-w-0">
                            <span
                                style={{ backgroundColor: conversation.avatar_color || "#4338CA" }}
                                className="w-8 h-8 rounded-full inline-flex items-center justify-center text-xs font-bold text-white shrink-0"
                            >
                                {getTwoLetterInitials(conversation.name)}
                            </span>
                            <div className="min-w-0">
                                <div className="text-sm font-bold text-ink truncate">{conversation.name}</div>
                                <div className="text-[11px] text-ink-muted tabular-nums">
                                    {members.length || conversation.member_count || 1} members
                                </div>
                            </div>
                        </div>
                    )}
                </div>

                <div className="flex items-center gap-1 shrink-0">
                    {conversation.kind === "group" && (
                        <button
                            type="button"
                            aria-label="Manage group members"
                            onClick={openMembersModal}
                            className="btn-press w-8 h-8 rounded-xl text-ink-2 hover:bg-field hover:text-ink inline-flex items-center justify-center cursor-pointer"
                        >
                            <Users size={17} />
                        </button>
                    )}
                    <button
                        type="button"
                        aria-label="Close chat"
                        onClick={onClose}
                        className="btn-press w-8 h-8 rounded-xl text-ink-2 hover:bg-field hover:text-ink inline-flex items-center justify-center cursor-pointer"
                    >
                        <X size={17} />
                    </button>
                </div>
            </div>

            {/* Messages Scroll Area */}
            <div
                ref={scrollRef}
                onScroll={handleScroll}
                className="flex-1 overflow-y-auto px-4 py-3.5 flex flex-col gap-2.5 bg-canvas/55"
            >
                {hasMore && (
                    <button
                        type="button"
                        disabled={loadingOlder}
                        onClick={handleLoadOlder}
                        className="self-center px-3 py-1 rounded-full bg-surface border border-rule text-[11px] font-semibold text-ink-2 hover:text-ink cursor-pointer"
                    >
                        {loadingOlder ? "Loading older..." : "Load older messages"}
                    </button>
                )}

                {loading ? (
                    <div className="text-xs text-ink-muted text-center py-8">Loading messages…</div>
                ) : messages.length === 0 ? (
                    <div className="text-xs text-ink-muted text-center py-8">
                        Say hello to start this conversation.
                    </div>
                ) : (
                    messages.map(msg => {
                        const mine = msg.sender_id === user.id;
                        return (
                            <div
                                key={msg.tempId || msg.id}
                                className={`flex flex-col max-w-[82%] ${mine ? "self-end items-end" : "self-start items-start"}`}
                            >
                                {!mine && conversation.kind === "group" && (
                                    <span className="text-[10px] font-semibold text-ink-muted mb-0.5 px-1">
                                        {msg.sender_name || "Student"}
                                    </span>
                                )}
                                <div
                                    className={`px-3.5 py-2 rounded-2xl text-[0.875rem] leading-snug break-words whitespace-pre-wrap ${
                                        msg.failed
                                            ? "bg-crimson-soft text-crimson border border-crimson/35"
                                            : mine
                                                ? "bg-cobalt text-surface rounded-br-md"
                                                : "bg-surface text-ink border border-rule rounded-bl-md"
                                    }`}
                                >
                                    {msg.body}
                                </div>
                                <div className="flex items-center gap-2 mt-0.5 px-1 text-[10px] text-ink-muted">
                                    <span>{formatChatTime(msg.created_at)}</span>
                                    {msg.failed && (
                                        <button
                                            type="button"
                                            onClick={() => sendBody(msg.body, msg.tempId)}
                                            className="inline-flex items-center gap-0.5 text-crimson font-semibold bg-transparent border-0 p-0 cursor-pointer"
                                        >
                                            <ArrowClockwise size={11} /> Retry
                                        </button>
                                    )}
                                </div>
                            </div>
                        );
                    })
                )}
            </div>

            {/* Message Input */}
            <form
                onSubmit={handleSubmit}
                className="p-3 border-t border-rule bg-surface flex items-center gap-2 shrink-0"
            >
                <label htmlFor={`chat-input-${conversation.id}`} className="sr-only">
                    Type a message
                </label>
                <input
                    id={`chat-input-${conversation.id}`}
                    value={draft}
                    onChange={e => setDraft(e.target.value)}
                    placeholder="Write a message..."
                    maxLength={2000}
                    className="flex-1 min-h-[38px] px-3.5 rounded-xl bg-field border border-transparent focus:border-rule-strong focus:bg-surface text-sm text-ink placeholder:text-ink-muted"
                />
                <button
                    type="submit"
                    disabled={sending || !draft.trim()}
                    aria-label="Send message"
                    className="btn-press w-9 h-9 rounded-xl bg-cobalt text-surface hover:bg-cobalt-hover disabled:opacity-50 inline-flex items-center justify-center cursor-pointer shrink-0"
                >
                    <PaperPlaneRight size={17} weight="fill" />
                </button>
            </form>

            {/* GROUP MEMBERS MODAL */}
            <ModalDialog
                open={membersOpen}
                onOpenChange={setMembersOpen}
                title={`${conversation.name} · Members`}
            >
                <div className="flex flex-col gap-4">
                    <div className="flex flex-col gap-1.5 max-h-56 overflow-y-auto">
                        {members.map(m => (
                            <div key={m.id} className="flex items-center justify-between gap-2 p-2 rounded-xl bg-field/60">
                                <div className="flex items-center gap-2.5 min-w-0">
                                    <Avatar name={m.full_name} src={m.profile_picture} size="sm" online={m.is_online} />
                                    <div className="min-w-0">
                                        <div className="text-sm font-semibold text-ink truncate">
                                            {m.full_name || "Student"}{m.role === "owner" ? " (Owner)" : ""}
                                        </div>
                                        <div className="text-xs text-ink-muted truncate">{m.department || "JIS Campus"}</div>
                                    </div>
                                </div>
                                {conversation.my_role === "owner" && m.id !== user.id && (
                                    <button
                                        type="button"
                                        aria-label={`Remove ${m.full_name || "member"}`}
                                        onClick={() => handleRemoveMember(m.id)}
                                        className="btn-press w-8 h-8 rounded-lg text-crimson hover:bg-crimson-soft inline-flex items-center justify-center cursor-pointer"
                                    >
                                        <Trash size={15} />
                                    </button>
                                )}
                            </div>
                        ))}
                    </div>

                    {addablePeople.length > 0 && (
                        <div className="pt-3 border-t border-rule">
                            <div className="text-xs font-bold text-ink mb-2">Add classmates</div>
                            <div className="flex flex-col gap-1 max-h-40 overflow-y-auto">
                                {addablePeople.slice(0, 12).map(p => (
                                    <div key={p.id} className="flex items-center justify-between gap-2 p-1.5 rounded-xl hover:bg-field">
                                        <div className="flex items-center gap-2 min-w-0">
                                            <Avatar name={p.full_name} src={p.profile_picture} size="xs" />
                                            <span className="text-xs font-semibold text-ink truncate">{p.full_name || "Student"}</span>
                                        </div>
                                        <button
                                            type="button"
                                            onClick={() => handleAddMember(p.id)}
                                            className="btn-press inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-cobalt-soft text-cobalt text-[11px] font-semibold cursor-pointer"
                                        >
                                            <UserPlus size={12} /> Add
                                        </button>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    <div className="pt-3 border-t border-rule flex justify-between items-center">
                        <button
                            type="button"
                            onClick={() => handleRemoveMember(user.id)}
                            className="btn-press inline-flex items-center gap-1.5 min-h-[36px] px-3.5 rounded-xl bg-crimson-soft text-crimson text-xs font-semibold cursor-pointer"
                        >
                            <SignOut size={14} /> Leave Group
                        </button>
                        <button
                            type="button"
                            onClick={() => setMembersOpen(false)}
                            className="btn-press min-h-[36px] px-4 rounded-xl border border-rule-strong text-xs font-semibold text-ink cursor-pointer"
                        >
                            Done
                        </button>
                    </div>
                </div>
            </ModalDialog>
        </div>
    );
}
