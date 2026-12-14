import { useEffect, useState } from "react";
import {
    ChatCircleDots,
    Check,
    MagnifyingGlass,
    UserMinus,
    UserPlus,
    X
} from "@phosphor-icons/react";
import { api } from "../../lib/api";
import type { BlockedUser, PersonSummary } from "../../lib/types";
import { Avatar } from "../ui";

interface Props {
    friends: PersonSummary[];
    incoming: PersonSummary[];
    outgoing: PersonSummary[];
    blocked: BlockedUser[];
    onOpenProfile: (userId: number) => void;
    onStartMessage: (userId: number) => void;
    onSendRequest: (userId: number) => Promise<void>;
    onRespondRequest: (userId: number, action: "accept" | "decline") => Promise<void>;
    onRemoveFriend: (userId: number) => Promise<void>;
    onUnblock: (userId: number) => Promise<void>;
}

type FriendsTab = "requests" | "friends" | "directory" | "blocked";

export function FriendsView({
    friends,
    incoming,
    outgoing,
    blocked,
    onOpenProfile,
    onStartMessage,
    onSendRequest,
    onRespondRequest,
    onRemoveFriend,
    onUnblock
}: Props) {
    const [tab, setTab] = useState<FriendsTab>(incoming.length > 0 ? "requests" : "friends");
    const [query, setQuery] = useState("");
    const [dept, setDept] = useState("");
    const [directory, setDirectory] = useState<PersonSummary[]>([]);
    const [loadingDir, setLoadingDir] = useState(false);

    useEffect(() => {
        if (tab !== "directory") return;
        const controller = new AbortController();
        const t = window.setTimeout(async () => {
            setLoadingDir(true);
            try {
                const res = await api<{ people: PersonSummary[] }>(
                    `/api/directory?q=${encodeURIComponent(query)}&department=${encodeURIComponent(dept)}`,
                    { signal: controller.signal }
                );
                if (!controller.signal.aborted && res.ok && res.data.success) {
                    setDirectory(res.data.people);
                }
            } catch {
                // aborted
            } finally {
                if (!controller.signal.aborted) setLoadingDir(false);
            }
        }, 180);
        return () => {
            window.clearTimeout(t);
            controller.abort();
        };
    }, [tab, query, dept, friends.length, incoming.length, outgoing.length]);

    const tabs: Array<{ id: FriendsTab; label: string; count?: number }> = [
        { id: "requests", label: "Requests", count: incoming.length },
        { id: "friends", label: "My Friends", count: friends.length },
        { id: "directory", label: "Find Classmates" },
        { id: "blocked", label: "Blocked", count: blocked.length }
    ];

    return (
        <div className="flex flex-col gap-4">
            <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                    <h1 className="text-2xl font-extrabold tracking-[-0.02em] text-ink m-0">Friends &amp; Classmates</h1>
                    <p className="text-sm text-ink-2 mt-0.5 mb-0">Connect with approved JIS University students across departments.</p>
                </div>
            </div>

            <div className="flex flex-wrap gap-1.5 bg-surface p-1.5 rounded-2xl border border-rule shadow-card" role="tablist">
                {tabs.map(t => (
                    <button
                        key={t.id}
                        type="button"
                        role="tab"
                        aria-selected={tab === t.id}
                        onClick={() => setTab(t.id)}
                        className={`btn-press flex-1 min-w-[110px] min-h-[36px] px-3 rounded-xl text-xs font-semibold cursor-pointer inline-flex items-center justify-center gap-1.5 ${
                            tab === t.id ? "bg-cobalt text-surface" : "text-ink-2 hover:bg-field hover:text-ink"
                        }`}
                    >
                        <span>{t.label}</span>
                        {typeof t.count === "number" && t.count > 0 && (
                            <span
                                className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold tabular-nums ${
                                    tab === t.id ? "bg-surface/20 text-surface" : "bg-field text-ink"
                                }`}
                            >
                                {t.count}
                            </span>
                        )}
                    </button>
                ))}
            </div>

            {/* REQUESTS TAB */}
            {tab === "requests" && (
                <div className="flex flex-col gap-4">
                    <div className="bg-surface rounded-2xl border border-rule shadow-card p-5">
                        <h2 className="text-sm font-bold text-ink m-0 mb-3">Received Requests ({incoming.length})</h2>
                        {incoming.length > 0 ? (
                            <div className="flex flex-col gap-3">
                                {incoming.map(p => (
                                    <div key={p.id} className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl bg-field/70">
                                        <button
                                            type="button"
                                            onClick={() => onOpenProfile(p.id)}
                                            className="flex items-center gap-3 text-left bg-transparent border-0 p-0 cursor-pointer min-w-0"
                                        >
                                            <Avatar name={p.full_name} src={p.profile_picture} size="md" online={p.is_online} />
                                            <div className="min-w-0">
                                                <div className="text-sm font-bold text-ink truncate">{p.full_name || "JIS Student"}</div>
                                                <div className="text-xs text-ink-muted truncate">
                                                    {p.mutual_count > 0 ? `${p.mutual_count} mutual friends · ` : ""}
                                                    {[p.department, p.course].filter(Boolean).join(" · ")}
                                                </div>
                                            </div>
                                        </button>
                                        <div className="flex items-center gap-2">
                                            <button
                                                type="button"
                                                onClick={() => onRespondRequest(p.id, "accept")}
                                                className="btn-press inline-flex items-center gap-1 min-h-[36px] px-3.5 rounded-xl bg-cobalt text-xs font-semibold text-surface hover:bg-cobalt-hover cursor-pointer"
                                            >
                                                <Check size={14} weight="bold" /> Accept
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => onRespondRequest(p.id, "decline")}
                                                className="btn-press inline-flex items-center gap-1 min-h-[36px] px-3 rounded-xl border border-rule-strong bg-surface text-xs font-semibold text-ink cursor-pointer"
                                            >
                                                <X size={14} /> Decline
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <p className="text-xs text-ink-muted m-0">No incoming friend requests.</p>
                        )}
                    </div>

                    <div className="bg-surface rounded-2xl border border-rule shadow-card p-5">
                        <h2 className="text-sm font-bold text-ink m-0 mb-3">Sent Requests ({outgoing.length})</h2>
                        {outgoing.length > 0 ? (
                            <div className="flex flex-col gap-2.5">
                                {outgoing.map(p => (
                                    <div key={p.id} className="flex items-center justify-between gap-3 p-3 rounded-xl bg-field/70">
                                        <button
                                            type="button"
                                            onClick={() => onOpenProfile(p.id)}
                                            className="flex items-center gap-3 text-left bg-transparent border-0 p-0 cursor-pointer min-w-0"
                                        >
                                            <Avatar name={p.full_name} src={p.profile_picture} size="sm" />
                                            <div className="min-w-0">
                                                <div className="text-sm font-semibold text-ink truncate">{p.full_name || "JIS Student"}</div>
                                                <div className="text-xs text-ink-muted truncate">{p.department || "JIS University"}</div>
                                            </div>
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => onRemoveFriend(p.id)}
                                            className="btn-press min-h-[34px] px-3 rounded-xl border border-rule-strong bg-surface text-xs font-semibold text-ink cursor-pointer"
                                        >
                                            Cancel
                                        </button>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <p className="text-xs text-ink-muted m-0">No pending sent requests.</p>
                        )}
                    </div>
                </div>
            )}

            {/* MY FRIENDS TAB */}
            {tab === "friends" && (
                <div className="bg-surface rounded-2xl border border-rule shadow-card p-5">
                    {friends.length > 0 ? (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            {friends.map(f => (
                                <div key={f.id} className="flex items-center justify-between gap-3 p-3 rounded-xl bg-field/70 border border-rule/60">
                                    <button
                                        type="button"
                                        onClick={() => onOpenProfile(f.id)}
                                        className="flex items-center gap-3 text-left bg-transparent border-0 p-0 cursor-pointer min-w-0 flex-1"
                                    >
                                        <Avatar name={f.full_name} src={f.profile_picture} size="md" online={f.is_online} />
                                        <div className="min-w-0">
                                            <div className="text-sm font-bold text-ink truncate">{f.full_name || "JIS Student"}</div>
                                            <div className="text-xs text-ink-muted truncate">
                                                {[f.department, f.course].filter(Boolean).join(" · ")}
                                            </div>
                                        </div>
                                    </button>
                                    <div className="flex items-center gap-1 shrink-0">
                                        <button
                                            type="button"
                                            aria-label={`Message ${f.full_name || "friend"}`}
                                            onClick={() => onStartMessage(f.id)}
                                            className="btn-press w-8 h-8 rounded-lg bg-cobalt-soft text-cobalt hover:bg-cobalt hover:text-surface inline-flex items-center justify-center cursor-pointer"
                                        >
                                            <ChatCircleDots size={16} />
                                        </button>
                                        <button
                                            type="button"
                                            aria-label={`Unfriend ${f.full_name || "friend"}`}
                                            onClick={() => onRemoveFriend(f.id)}
                                            className="btn-press w-8 h-8 rounded-lg bg-surface border border-rule text-ink-muted hover:text-crimson hover:border-crimson/30 inline-flex items-center justify-center cursor-pointer"
                                        >
                                            <UserMinus size={15} />
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="text-center py-8">
                            <p className="text-sm font-semibold text-ink m-0">You haven&apos;t connected with classmates yet.</p>
                            <button
                                type="button"
                                onClick={() => setTab("directory")}
                                className="btn-press mt-3 min-h-[38px] px-4 rounded-xl bg-cobalt text-xs font-semibold text-surface cursor-pointer"
                            >
                                Browse Student Directory
                            </button>
                        </div>
                    )}
                </div>
            )}

            {/* FIND CLASSMATES DIRECTORY TAB */}
            {tab === "directory" && (
                <div className="flex flex-col gap-3">
                    <div className="flex flex-wrap gap-2">
                        <div className="relative flex-1 min-w-[200px]">
                            <input
                                type="search"
                                value={query}
                                onChange={e => setQuery(e.target.value)}
                                placeholder="Search students by name, handle, or course..."
                                aria-label="Search student directory"
                                className="w-full min-h-[40px] pl-3.5 pr-9 rounded-xl border border-rule bg-surface text-sm text-ink"
                            />
                            <MagnifyingGlass size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-muted pointer-events-none" />
                        </div>
                        <select
                            value={dept}
                            onChange={e => setDept(e.target.value)}
                            aria-label="Filter by department"
                            className="min-h-[40px] px-3 rounded-xl border border-rule bg-surface text-sm text-ink"
                        >
                            <option value="">All Departments</option>
                            <option value="Computer Science">Computer Science</option>
                            <option value="Information Technology">Information Technology</option>
                            <option value="Electronics & Communication">Electronics &amp; Communication</option>
                            <option value="Electrical Engineering">Electrical Engineering</option>
                            <option value="Mechanical Engineering">Mechanical Engineering</option>
                            <option value="Civil Engineering">Civil Engineering</option>
                            <option value="Management">Management</option>
                            <option value="Pharmacy">Pharmacy</option>
                        </select>
                    </div>

                    <div className="bg-surface rounded-2xl border border-rule shadow-card p-5">
                        {loadingDir ? (
                            <p className="text-xs text-ink-muted m-0 py-4 text-center">Searching directory…</p>
                        ) : directory.length > 0 ? (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                {directory.map(p => (
                                    <div key={p.id} className="flex items-center justify-between gap-3 p-3 rounded-xl bg-field/70 border border-rule/60">
                                        <button
                                            type="button"
                                            onClick={() => onOpenProfile(p.id)}
                                            className="flex items-center gap-3 text-left bg-transparent border-0 p-0 cursor-pointer min-w-0 flex-1"
                                        >
                                            <Avatar name={p.full_name} src={p.profile_picture} size="md" online={p.is_online} />
                                            <div className="min-w-0">
                                                <div className="text-sm font-bold text-ink truncate">{p.full_name || "JIS Student"}</div>
                                                <div className="text-xs text-ink-muted truncate">
                                                    {p.mutual_count > 0 ? `${p.mutual_count} mutual · ` : ""}
                                                    {p.department || "JIS University"}
                                                </div>
                                            </div>
                                        </button>

                                        {p.relationship === "friends" ? (
                                            <button
                                                type="button"
                                                onClick={() => onStartMessage(p.id)}
                                                className="btn-press min-h-[32px] px-3 rounded-lg bg-cobalt-soft text-cobalt text-xs font-semibold cursor-pointer shrink-0"
                                            >
                                                Message
                                            </button>
                                        ) : p.relationship === "outgoing_pending" ? (
                                            <button
                                                type="button"
                                                onClick={() => onRemoveFriend(p.id)}
                                                className="btn-press min-h-[32px] px-3 rounded-lg border border-rule-strong bg-surface text-xs font-semibold text-ink-2 cursor-pointer shrink-0"
                                            >
                                                Requested
                                            </button>
                                        ) : p.relationship === "incoming_pending" ? (
                                            <button
                                                type="button"
                                                onClick={() => onRespondRequest(p.id, "accept")}
                                                className="btn-press min-h-[32px] px-3 rounded-lg bg-cobalt text-surface text-xs font-semibold cursor-pointer shrink-0"
                                            >
                                                Accept
                                            </button>
                                        ) : (
                                            <button
                                                type="button"
                                                onClick={() => onSendRequest(p.id)}
                                                className="btn-press inline-flex items-center gap-1 min-h-[32px] px-3 rounded-lg bg-cobalt text-surface text-xs font-semibold cursor-pointer shrink-0"
                                            >
                                                <UserPlus size={13} /> Add
                                            </button>
                                        )}
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <p className="text-xs text-ink-muted m-0 py-6 text-center">No matching classmates found.</p>
                        )}
                    </div>
                </div>
            )}

            {/* BLOCKED TAB */}
            {tab === "blocked" && (
                <div className="bg-surface rounded-2xl border border-rule shadow-card p-5">
                    {blocked.length > 0 ? (
                        <div className="flex flex-col gap-2.5">
                            {blocked.map(b => (
                                <div key={b.id} className="flex items-center justify-between gap-3 p-3 rounded-xl bg-field/70">
                                    <div className="flex items-center gap-3 min-w-0">
                                        <Avatar name={b.full_name} src={b.profile_picture} size="sm" />
                                        <div className="min-w-0">
                                            <div className="text-sm font-semibold text-ink truncate">{b.full_name || "JIS Student"}</div>
                                            <div className="text-xs text-ink-muted truncate">{b.department || "JIS University"}</div>
                                        </div>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => onUnblock(b.id)}
                                        className="btn-press min-h-[34px] px-3.5 rounded-xl border border-rule-strong bg-surface text-xs font-semibold text-ink hover:bg-field cursor-pointer"
                                    >
                                        Unblock
                                    </button>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <p className="text-xs text-ink-muted m-0 py-4 text-center">You have not blocked anyone.</p>
                    )}
                </div>
            )}
        </div>
    );
}
