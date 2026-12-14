import React, { useState } from "react";
import {
    Checks,
    MagnifyingGlass,
    PlusCircle,
    ChatCircleText
} from "@phosphor-icons/react";
import { api, formatChatTime, getTwoLetterInitials } from "../../lib/api";
import type { Conversation, PersonSummary, User } from "../../lib/types";
import { Avatar, ModalDialog, useToast } from "../ui";

const GROUP_COLORS = ["#EA580C", "#4338CA", "#059669", "#E11D48", "#0284C7", "#D97706"];

interface Props {
    user: User;
    conversations: Conversation[];
    activeConversationId: number | null;
    friends: PersonSummary[];
    onSelectConversation: (conv: Conversation) => void;
    onOpenAllMessages: () => void;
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

    // Create Group state
    const [groupName, setGroupName] = useState("");
    const [groupColor, setGroupColor] = useState(GROUP_COLORS[0]);
    const [selectedMemberIds, setSelectedMemberIds] = useState<number[]>([]);
    const [groupBusy, setGroupBusy] = useState(false);
    const [groupErr, setGroupErr] = useState<string | null>(null);

    // Directory search for starting a DM or adding to group
    const [peopleQuery, setPeopleQuery] = useState("");
    const [directoryPeople, setDirectoryPeople] = useState<PersonSummary[]>([]);

    const loadDirectory = async (q = "") => {
        const res = await api<{ people: PersonSummary[] }>(`/api/directory?q=${encodeURIComponent(q)}`);
        if (res.ok && res.data.success) setDirectoryPeople(res.data.people);
    };

    const q = search.trim().toLowerCase();
    const directs = conversations
        .filter(c => c.kind === "direct")
        .filter(c => !q || `${c.name} ${c.last_message?.body || ""}`.toLowerCase().includes(q));
    const groups = conversations
        .filter(c => c.kind === "group")
        .filter(c => !q || `${c.name} ${c.last_message?.body || ""}`.toLowerCase().includes(q));

    const handleStartDirect = async (targetUserId: number) => {
        const res = await api<{ conversation: Conversation }>("/api/conversations/direct", {
            method: "POST",
            body: { userId: targetUserId }
        });
        if (!res.ok || !res.data.success) {
            toast(res.data.message || "Could not start conversation.", "error");
            return;
        }
        setStartDmOpen(false);
        onConversationCreated(res.data.conversation);
    };

    const handleCreateGroup = async (e: React.FormEvent) => {
        e.preventDefault();
        setGroupErr(null);
        if (groupName.trim().length < 2) {
            setGroupErr("Enter a group name (at least 2 characters).");
            return;
        }
        setGroupBusy(true);
        const res = await api<{ conversation: Conversation }>("/api/conversations/group", {
            method: "POST",
            body: {
                name: groupName.trim(),
                avatarColor: groupColor,
                memberIds: selectedMemberIds
            }
        });
        setGroupBusy(false);
        if (!res.ok || !res.data.success) {
            setGroupErr(res.data.message || "Could not create group.");
            return;
        }
        setGroupName("");
        setSelectedMemberIds([]);
        setGroupModalOpen(false);
        onConversationCreated(res.data.conversation);
        toast("Chat group created.", "success");
    };

    const pickerList = peopleQuery.trim()
        ? directoryPeople
        : (friends.length > 0 ? friends : directoryPeople);

    return (
        <div className="flex flex-col gap-5 h-full p-4 overflow-y-auto no-scrollbar">
            {/* Independent Inbox Search (matches reference top search) */}
            <div className="relative">
                <input
                    type="search"
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                    placeholder="Search message/group"
                    aria-label="Search conversations and groups"
                    className="w-full h-[38px] pl-3.5 pr-9 rounded-xl bg-field border border-transparent focus:border-rule-strong focus:bg-surface text-xs text-ink placeholder:text-ink-muted transition-colors"
                />
                <MagnifyingGlass
                    size={15}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-muted pointer-events-none"
                />
            </div>

            {/* MESSAGE SECTION */}
            <div>
                <div className="flex items-center justify-between mb-3">
                    <h3 className="text-[0.94rem] font-bold text-ink m-0">Message</h3>
                    <button
                        type="button"
                        onClick={onOpenAllMessages}
                        className="text-xs font-semibold text-terracotta-text hover:underline bg-transparent border-0 cursor-pointer"
                    >
                        See All
                    </button>
                </div>

                {directs.length > 0 ? (
                    <div className="flex flex-col gap-1">
                        {directs.slice(0, 7).map(conv => {
                            const isAct = activeConversationId === conv.id;
                            const last = conv.last_message;
                            const isMine = last?.sender_id === user.id;
                            const isReadByPeer = Boolean(
                                isMine && last && conv.peer_last_read_id && conv.peer_last_read_id >= last.id
                            );
                            return (
                                <button
                                    key={conv.id}
                                    type="button"
                                    onClick={() => onSelectConversation(conv)}
                                    className={`flex items-center gap-2.5 w-full text-left p-2 -mx-2 rounded-xl cursor-pointer transition-colors ${
                                        isAct ? "bg-cobalt-soft/70" : "hover:bg-field"
                                    }`}
                                >
                                    <Avatar
                                        name={conv.name}
                                        src={conv.peer?.profile_picture}
                                        size="sm"
                                        online={Boolean(conv.peer?.is_online)}
                                    />
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-baseline justify-between gap-2">
                                            <strong className="text-[0.82rem] font-semibold text-ink truncate">
                                                {conv.name}
                                            </strong>
                                            <span className="text-[10px] text-ink-muted shrink-0 tabular-nums">
                                                {formatChatTime(last?.created_at || conv.updated_at)}
                                            </span>
                                        </div>
                                        <div className="flex items-center justify-between gap-2 mt-0.5">
                                            <p className="text-xs text-ink-muted m-0 truncate">
                                                {last
                                                    ? `${isMine ? "You : " : ""}${last.body}`
                                                    : "No messages yet"}
                                            </p>
                                            {conv.unread_count > 0 ? (
                                                <span className="pop-in min-w-[18px] h-[18px] px-1 rounded-full bg-crimson text-surface text-[10px] font-bold inline-flex items-center justify-center shrink-0 tabular-nums">
                                                    {conv.unread_count > 99 ? "99+" : conv.unread_count}
                                                </span>
                                            ) : isReadByPeer ? (
                                                <Checks size={14} className="text-cobalt shrink-0" aria-label="Read" />
                                            ) : null}
                                        </div>
                                    </div>
                                </button>
                            );
                        })}
                    </div>
                ) : (
                    <div className="rounded-xl bg-field/80 border border-rule p-3.5 text-center">
                        <p className="text-xs text-ink-muted m-0">No direct messages yet.</p>
                        <button
                            type="button"
                            onClick={() => {
                                setStartDmOpen(true);
                                loadDirectory("");
                            }}
                            className="btn-press mt-2.5 inline-flex items-center gap-1.5 min-h-[32px] px-3 rounded-lg bg-cobalt text-[11px] font-semibold text-surface cursor-pointer"
                        >
                            <ChatCircleText size={14} /> Start conversation
                        </button>
                    </div>
                )}
            </div>

            {/* GROUP SECTION (DISTINCT FROM CLUBS) */}
            <div className="pt-4 border-t border-rule mt-auto">
                <div className="flex items-center justify-between mb-3">
                    <h3 className="text-[0.94rem] font-bold text-ink m-0">Group</h3>
                    <button
                        type="button"
                        onClick={onOpenAllMessages}
                        className="text-xs font-semibold text-terracotta-text hover:underline bg-transparent border-0 cursor-pointer"
                    >
                        See All
                    </button>
                </div>

                <div className="flex flex-col gap-1.5">
                    {groups.length > 0 ? (
                        groups.slice(0, 4).map(grp => (
                            <button
                                key={grp.id}
                                type="button"
                                onClick={() => onSelectConversation(grp)}
                                className={`flex items-center gap-3 w-full text-left p-1.5 -mx-1.5 rounded-xl cursor-pointer transition-colors ${
                                    activeConversationId === grp.id ? "bg-cobalt-soft/70" : "hover:bg-field"
                                }`}
                            >
                                <span
                                    style={{ backgroundColor: grp.avatar_color || "#4338CA" }}
                                    className="w-9 h-9 rounded-full inline-flex items-center justify-center text-xs font-bold text-white shrink-0"
                                >
                                    {getTwoLetterInitials(grp.name)}
                                </span>
                                <span className="min-w-0 flex-1">
                                    <strong className="block text-[0.83rem] font-semibold text-ink truncate">
                                        {grp.name}
                                    </strong>
                                    <span className="block text-[11px] text-ink-muted truncate">
                                        {grp.last_message?.body || `${grp.member_count || 1} members`}
                                    </span>
                                </span>
                                {grp.unread_count > 0 && (
                                    <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-crimson text-surface text-[10px] font-bold inline-flex items-center justify-center shrink-0 tabular-nums">
                                        {grp.unread_count}
                                    </span>
                                )}
                            </button>
                        ))
                    ) : (
                        <p className="text-xs text-ink-muted m-0 py-1">No chat groups yet.</p>
                    )}
                </div>

                {/* Bottom Add Group (+) button matching reference */}
                <button
                    type="button"
                    onClick={() => {
                        setGroupModalOpen(true);
                        loadDirectory("");
                    }}
                    className="btn-press mt-4 w-full min-h-[40px] px-3.5 rounded-xl bg-field hover:bg-paper-warm text-xs font-semibold text-ink flex items-center justify-between cursor-pointer"
                >
                    <span>Add Group</span>
                    <PlusCircle size={18} className="text-ink-2" />
                </button>
            </div>

            {/* START CONVERSATION MODAL */}
            <ModalDialog
                open={startDmOpen}
                onOpenChange={setStartDmOpen}
                title="Start a Conversation"
                description="Choose an approved JIS Campus classmate to message."
            >
                <div className="flex flex-col gap-3">
                    <input
                        type="search"
                        value={peopleQuery}
                        onChange={e => {
                            setPeopleQuery(e.target.value);
                            loadDirectory(e.target.value);
                        }}
                        placeholder="Search students by name or department..."
                        className="w-full min-h-[40px] px-3.5 rounded-xl border border-rule-strong bg-surface text-sm"
                    />
                    <div className="max-h-72 overflow-y-auto flex flex-col gap-1">
                        {pickerList.length > 0 ? (
                            pickerList.map(p => (
                                <button
                                    key={p.id}
                                    type="button"
                                    onClick={() => handleStartDirect(p.id)}
                                    className="flex items-center gap-3 w-full text-left p-2.5 rounded-xl hover:bg-field cursor-pointer"
                                >
                                    <Avatar name={p.full_name} src={p.profile_picture} size="sm" online={p.is_online} />
                                    <div className="min-w-0 flex-1">
                                        <div className="text-sm font-semibold text-ink truncate">{p.full_name || "JIS Student"}</div>
                                        <div className="text-xs text-ink-muted truncate">{p.department || "JIS University"}</div>
                                    </div>
                                    <span className="text-xs font-semibold text-cobalt">Message</span>
                                </button>
                            ))
                        ) : (
                            <p className="text-xs text-ink-muted text-center py-4 m-0">No matching students found.</p>
                        )}
                    </div>
                </div>
            </ModalDialog>

            {/* CREATE CHAT GROUP MODAL */}
            <ModalDialog
                open={groupModalOpen}
                onOpenChange={setGroupModalOpen}
                title="Create Chat Group"
                description="Chat groups are private messaging spaces separate from public campus clubs."
            >
                <form onSubmit={handleCreateGroup} className="flex flex-col gap-4">
                    <div>
                        <label htmlFor="chatGroupName" className="block text-xs font-semibold text-ink mb-1">
                            Group Name
                        </label>
                        <input
                            id="chatGroupName"
                            required
                            maxLength={60}
                            value={groupName}
                            onChange={e => setGroupName(e.target.value)}
                            placeholder="e.g., SIH Hackathon Team"
                            className="w-full min-h-[40px] px-3.5 rounded-xl border border-rule-strong bg-surface text-sm"
                        />
                    </div>

                    <div>
                        <span className="block text-xs font-semibold text-ink mb-1.5">Badge Color</span>
                        <div className="flex items-center gap-2">
                            {GROUP_COLORS.map(color => (
                                <button
                                    key={color}
                                    type="button"
                                    aria-label={`Select color ${color}`}
                                    onClick={() => setGroupColor(color)}
                                    style={{ backgroundColor: color }}
                                    className={`w-7 h-7 rounded-full cursor-pointer ${
                                        groupColor === color ? "ring-2 ring-offset-2 ring-ink" : ""
                                    }`}
                                />
                            ))}
                        </div>
                    </div>

                    <div>
                        <span className="block text-xs font-semibold text-ink mb-1.5">
                            Add Members ({selectedMemberIds.length} selected)
                        </span>
                        <div className="max-h-48 overflow-y-auto border border-rule rounded-xl p-1.5 flex flex-col gap-1">
                            {pickerList.length > 0 ? (
                                pickerList.map(p => {
                                    const checked = selectedMemberIds.includes(p.id);
                                    return (
                                        <label
                                            key={p.id}
                                            className="flex items-center gap-2.5 px-2.5 py-2 rounded-lg hover:bg-field cursor-pointer text-sm"
                                        >
                                            <input
                                                type="checkbox"
                                                checked={checked}
                                                onChange={() =>
                                                    setSelectedMemberIds(prev =>
                                                        prev.includes(p.id) ? prev.filter(id => id !== p.id) : [...prev, p.id]
                                                    )
                                                }
                                                className="accent-cobalt w-4 h-4"
                                            />
                                            <Avatar name={p.full_name} src={p.profile_picture} size="xs" />
                                            <span className="truncate font-medium text-ink">{p.full_name || "JIS Student"}</span>
                                        </label>
                                    );
                                })
                            ) : (
                                <p className="text-xs text-ink-muted p-2 m-0">No other students available to add.</p>
                            )}
                        </div>
                    </div>

                    {groupErr && (
                        <div className="rounded-xl border border-crimson/35 bg-crimson-soft px-3 py-2 text-xs text-crimson" role="alert">
                            {groupErr}
                        </div>
                    )}

                    <div className="flex justify-end gap-2 pt-2">
                        <button
                            type="button"
                            onClick={() => setGroupModalOpen(false)}
                            className="btn-press min-h-[38px] px-4 rounded-xl border border-rule-strong text-xs font-semibold text-ink cursor-pointer"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={groupBusy}
                            className="btn-press min-h-[38px] px-5 rounded-xl bg-cobalt text-xs font-semibold text-surface hover:bg-cobalt-hover cursor-pointer"
                        >
                            {groupBusy ? "Creating..." : "Create Group"}
                        </button>
                    </div>
                </form>
            </ModalDialog>
        </div>
    );
}
