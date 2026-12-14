import React, { useEffect, useRef, useState } from "react";
import {
    Bell,
    BookmarkSimple,
    CalendarBlank,
    CaretDown,
    ChatCircleDots,
    FileText,
    GearSix,
    List,
    MagnifyingGlass,
    ShieldCheck,
    ShoppingBag,
    SignOut,
    User as UserIcon,
    UserPlus,
    UsersThree,
    X
} from "@phosphor-icons/react";
import { api, formatRelativeTime } from "../../lib/api";
import type { GlobalSearchResult, NotificationItem, PersonSummary, User } from "../../lib/types";
import { Avatar, BrandMark } from "../ui";
import type { DashboardView } from "./LeftSidebar";

interface Props {
    user: User;
    unreadNotifications: number;
    unreadMessages: number;
    pendingRequests: number;
    recentRequests: PersonSummary[];
    recentNotifications: NotificationItem[];
    onNavigate: (view: DashboardView, opts?: { profileId?: number; postId?: number }) => void;
    onOpenMobileNav: () => void;
    onOpenMessagesDrawer: () => void;
    onOpenSettings: () => void;
    onRespondRequest: (userId: number, action: "accept" | "decline") => void;
    onMarkNotificationRead: (n: NotificationItem) => void;
    onLogout: () => void;
}

type PopoverKind = "requests" | "notifications" | "account" | null;

export function DashboardHeader({
    user,
    unreadNotifications,
    unreadMessages,
    pendingRequests,
    recentRequests,
    recentNotifications,
    onNavigate,
    onOpenMobileNav,
    onOpenMessagesDrawer,
    onOpenSettings,
    onRespondRequest,
    onMarkNotificationRead,
    onLogout
}: Props) {
    const [query, setQuery] = useState("");
    const [searchOpen, setSearchOpen] = useState(false);
    const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
    const [searching, setSearching] = useState(false);
    const [results, setResults] = useState<GlobalSearchResult | null>(null);
    const [activeIdx, setActiveIdx] = useState(-1);
    const [popover, setPopover] = useState<PopoverKind>(null);

    const headerRef = useRef<HTMLElement | null>(null);
    const searchInputRef = useRef<HTMLInputElement | null>(null);

    // Close popovers on outside click or Escape
    useEffect(() => {
        const onDocClick = (e: MouseEvent) => {
            if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
                setPopover(null);
                setSearchOpen(false);
            }
        };
        const onKey = (e: KeyboardEvent) => {
            if (e.key === "Escape") {
                setPopover(null);
                setSearchOpen(false);
                setMobileSearchOpen(false);
            }
        };
        document.addEventListener("mousedown", onDocClick);
        document.addEventListener("keydown", onKey);
        return () => {
            document.removeEventListener("mousedown", onDocClick);
            document.removeEventListener("keydown", onKey);
        };
    }, []);

    // Debounced global search with AbortController
    useEffect(() => {
        const trimmed = query.trim();
        if (!trimmed) {
            setResults(null);
            setSearching(false);
            setActiveIdx(-1);
            return;
        }
        const controller = new AbortController();
        const timer = window.setTimeout(async () => {
            setSearching(true);
            try {
                const res = await api<GlobalSearchResult>(`/api/search?q=${encodeURIComponent(trimmed)}`, {
                    signal: controller.signal
                });
                if (!controller.signal.aborted && res.ok && res.data.success) {
                    setResults(res.data);
                    setActiveIdx(-1);
                }
            } catch {
                // aborted
            } finally {
                if (!controller.signal.aborted) setSearching(false);
            }
        }, 220);

        return () => {
            window.clearTimeout(timer);
            controller.abort();
        };
    }, [query]);

    // Flatten keyboard-navigable search entries
    const flatItems: Array<{ key: string; label: string; sub: string; onSelect: () => void }> = [];
    if (results) {
        for (const p of results.people) {
            flatItems.push({
                key: `person-${p.id}`,
                label: p.full_name || "JIS Student",
                sub: [p.department, p.course].filter(Boolean).join(" · ") || "Student",
                onSelect: () => onNavigate("profile", { profileId: p.id })
            });
        }
        for (const post of results.posts) {
            flatItems.push({
                key: `post-${post.id}`,
                label: post.study_subject || post.content.slice(0, 68),
                sub: `Post by ${post.full_name || "Student"}`,
                onSelect: () => onNavigate("feed", { postId: post.id })
            });
        }
        for (const ev of results.events) {
            flatItems.push({
                key: `event-${ev.id}`,
                label: ev.title,
                sub: `Event · ${ev.event_date}`,
                onSelect: () => onNavigate("events")
            });
        }
        for (const club of results.clubs) {
            flatItems.push({
                key: `club-${club.id}`,
                label: club.name,
                sub: "Student Club",
                onSelect: () => onNavigate("clubs")
            });
        }
        for (const item of results.listings) {
            flatItems.push({
                key: `listing-${item.id}`,
                label: item.title,
                sub: `Marketplace · ${item.is_free ? "Free" : `₹${item.price_inr}`}`,
                onSelect: () => onNavigate("marketplace")
            });
        }
        for (const f of results.files) {
            flatItems.push({
                key: `file-${f.id}`,
                label: f.title,
                sub: `File · ${f.subject || f.original_name}`,
                onSelect: () => onNavigate("files")
            });
        }
    }

    const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (!searchOpen || flatItems.length === 0) return;
        if (e.key === "ArrowDown") {
            e.preventDefault();
            setActiveIdx(i => (i + 1) % flatItems.length);
        } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setActiveIdx(i => (i <= 0 ? flatItems.length - 1 : i - 1));
        } else if (e.key === "Enter" && activeIdx >= 0 && flatItems[activeIdx]) {
            e.preventDefault();
            flatItems[activeIdx].onSelect();
            setSearchOpen(false);
            setMobileSearchOpen(false);
            setQuery("");
        }
    };

    const renderSearchDropdown = () => {
        if (!searchOpen || !query.trim()) return null;
        return (
            <div
                role="listbox"
                aria-label="Search results"
                className="absolute left-0 right-0 top-[calc(100%+8px)] z-50 bg-surface border border-rule rounded-2xl shadow-popover max-h-[420px] overflow-y-auto p-2"
            >
                {searching && !results ? (
                    <div className="px-3 py-4 text-xs text-ink-muted">Searching JIS Campus…</div>
                ) : flatItems.length === 0 ? (
                    <div className="px-3 py-5 text-center">
                        <p className="text-sm font-semibold text-ink m-0">No matches for “{query.trim()}”</p>
                        <p className="text-xs text-ink-muted mt-1 mb-0">Try a student name, department, event, club, or textbook.</p>
                    </div>
                ) : (
                    <div className="flex flex-col gap-0.5">
                        {flatItems.map((item, idx) => (
                            <button
                                key={item.key}
                                type="button"
                                role="option"
                                aria-selected={idx === activeIdx}
                                onClick={() => {
                                    item.onSelect();
                                    setSearchOpen(false);
                                    setMobileSearchOpen(false);
                                    setQuery("");
                                }}
                                className={`flex items-center justify-between gap-3 w-full text-left px-3 py-2.5 rounded-xl cursor-pointer transition-colors ${
                                    idx === activeIdx ? "bg-cobalt-soft text-cobalt" : "hover:bg-field text-ink"
                                }`}
                            >
                                <div className="min-w-0">
                                    <div className="text-sm font-semibold truncate">{item.label}</div>
                                    <div className="text-xs text-ink-muted truncate">{item.sub}</div>
                                </div>
                                {item.key.startsWith("event-") && <CalendarBlank size={15} className="text-ink-muted shrink-0" />}
                                {item.key.startsWith("club-") && <UsersThree size={15} className="text-ink-muted shrink-0" />}
                                {item.key.startsWith("listing-") && <ShoppingBag size={15} className="text-ink-muted shrink-0" />}
                                {item.key.startsWith("file-") && <FileText size={15} className="text-ink-muted shrink-0" />}
                            </button>
                        ))}
                    </div>
                )}
            </div>
        );
    };

    return (
        <header
            ref={headerRef}
            className="sticky top-0 z-40 h-[64px] bg-surface border-b border-rule"
        >
            <div className="max-w-[1600px] h-full mx-auto px-3 sm:px-5 flex items-center justify-between gap-3">
                {/* Left Brand aligned with 220px left rail on wide desktop */}
                <div className="flex items-center gap-2 xl:w-[208px] shrink-0">
                    <button
                        type="button"
                        onClick={onOpenMobileNav}
                        aria-label="Open campus menu"
                        className="hidden md:inline-flex lg:hidden items-center justify-center w-9 h-9 rounded-xl text-ink-2 hover:bg-field hover:text-ink cursor-pointer"
                    >
                        <List size={20} />
                    </button>
                    <BrandMark href="/campus.html" compact />
                </div>

                {/* Broad, quiet center search field (matching reference) */}
                <div className="hidden md:block flex-1 max-w-[580px] relative">
                    <input
                        ref={searchInputRef}
                        type="search"
                        value={query}
                        onFocus={() => setSearchOpen(true)}
                        onChange={e => {
                            setQuery(e.target.value);
                            setSearchOpen(true);
                        }}
                        onKeyDown={handleSearchKeyDown}
                        placeholder="Search people, posts, events, clubs, marketplace..."
                        aria-label="Search JIS Campus"
                        className="w-full h-[40px] pl-4 pr-10 rounded-xl bg-field border border-transparent focus:border-rule-strong focus:bg-surface text-sm text-ink placeholder:text-ink-muted transition-colors"
                    />
                    {query ? (
                        <button
                            type="button"
                            aria-label="Clear search"
                            onClick={() => {
                                setQuery("");
                                setResults(null);
                                searchInputRef.current?.focus();
                            }}
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 w-6 h-6 rounded-lg inline-flex items-center justify-center text-ink-muted hover:bg-paper-warm hover:text-ink cursor-pointer"
                        >
                            <X size={14} />
                        </button>
                    ) : (
                        <MagnifyingGlass
                            size={17}
                            className="absolute right-3.5 top-1/2 -translate-y-1/2 text-ink-muted pointer-events-none"
                        />
                    )}
                    {renderSearchDropdown()}
                </div>

                {/* Right Utility Icons in EXACT Reference Order: Requests, Inbox, Notifications, Avatar Menu */}
                <div className="flex items-center gap-1 sm:gap-1.5 relative">
                    {/* Mobile Search Toggle */}
                    <button
                        type="button"
                        onClick={() => setMobileSearchOpen(s => !s)}
                        aria-label="Search JIS Campus"
                        className="md:hidden btn-press inline-flex items-center justify-center w-9 h-9 rounded-xl text-ink-2 hover:bg-field hover:text-ink cursor-pointer"
                    >
                        <MagnifyingGlass size={20} />
                    </button>

                    {/* 1. Friend Requests */}
                    <div className="relative">
                        <button
                            type="button"
                            aria-label="Friend requests"
                            aria-expanded={popover === "requests"}
                            onClick={() => setPopover(p => (p === "requests" ? null : "requests"))}
                            className={`btn-press relative inline-flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-xl cursor-pointer ${
                                popover === "requests" ? "bg-cobalt-soft text-cobalt" : "text-ink-2 hover:bg-field hover:text-ink"
                            }`}
                        >
                            <UserPlus size={20} />
                            {pendingRequests > 0 && (
                                <span className="pop-in absolute top-1 right-1 min-w-[16px] h-4 px-1 rounded-full bg-crimson text-surface text-[10px] font-bold flex items-center justify-center tabular-nums">
                                    {pendingRequests > 9 ? "9+" : pendingRequests}
                                </span>
                            )}
                        </button>

                        {popover === "requests" && (
                            <div className="absolute right-0 top-[calc(100%+8px)] z-50 w-[300px] bg-surface border border-rule rounded-2xl shadow-popover p-3.5">
                                <div className="flex items-center justify-between mb-2.5">
                                    <strong className="text-sm font-bold text-ink">Friend Requests</strong>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setPopover(null);
                                            onNavigate("friends");
                                        }}
                                        className="text-xs font-semibold text-terracotta-text hover:underline bg-transparent border-0 cursor-pointer"
                                    >
                                        See All
                                    </button>
                                </div>
                                {recentRequests.length > 0 ? (
                                    <div className="flex flex-col gap-2.5">
                                        {recentRequests.slice(0, 4).map(r => (
                                            <div key={r.id} className="flex items-center gap-2.5">
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setPopover(null);
                                                        onNavigate("profile", { profileId: r.id });
                                                    }}
                                                    className="bg-transparent border-0 p-0 cursor-pointer shrink-0"
                                                >
                                                    <Avatar name={r.full_name} src={r.profile_picture} size="sm" />
                                                </button>
                                                <div className="flex-1 min-w-0">
                                                    <div className="text-xs font-semibold text-ink truncate">{r.full_name || "JIS Student"}</div>
                                                    <div className="text-[11px] text-ink-muted truncate">
                                                        {r.mutual_count > 0 ? `${r.mutual_count} mutual friends` : r.department || "JIS University"}
                                                    </div>
                                                </div>
                                                <div className="flex items-center gap-1 shrink-0">
                                                    <button
                                                        type="button"
                                                        onClick={() => onRespondRequest(r.id, "accept")}
                                                        className="btn-press px-2.5 py-1 rounded-lg bg-cobalt text-[11px] font-semibold text-surface cursor-pointer"
                                                    >
                                                        Accept
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => onRespondRequest(r.id, "decline")}
                                                        className="btn-press px-2 py-1 rounded-lg bg-field text-[11px] font-semibold text-ink-2 hover:text-ink cursor-pointer"
                                                    >
                                                        Skip
                                                    </button>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                ) : (
                                    <p className="text-xs text-ink-muted m-0 py-2">No pending requests right now.</p>
                                )}
                            </div>
                        )}
                    </div>

                    {/* 2. Inbox / Messages */}
                    <button
                        type="button"
                        aria-label="Messages inbox"
                        onClick={() => {
                            setPopover(null);
                            onOpenMessagesDrawer();
                        }}
                        className="btn-press relative inline-flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-xl text-ink-2 hover:bg-field hover:text-ink cursor-pointer"
                    >
                        <ChatCircleDots size={20} />
                        {unreadMessages > 0 && (
                            <span className="pop-in absolute top-1 right-1 min-w-[16px] h-4 px-1 rounded-full bg-crimson text-surface text-[10px] font-bold flex items-center justify-center tabular-nums">
                                {unreadMessages > 99 ? "99+" : unreadMessages}
                            </span>
                        )}
                    </button>

                    {/* 3. Notifications */}
                    <div className="relative">
                        <button
                            type="button"
                            aria-label="Notifications"
                            aria-expanded={popover === "notifications"}
                            onClick={() => setPopover(p => (p === "notifications" ? null : "notifications"))}
                            className={`btn-press relative inline-flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-xl cursor-pointer ${
                                popover === "notifications" ? "bg-cobalt-soft text-cobalt" : "text-ink-2 hover:bg-field hover:text-ink"
                            }`}
                        >
                            <Bell size={20} />
                            {unreadNotifications > 0 && (
                                <span className="pop-in absolute top-1 right-1 min-w-[16px] h-4 px-1 rounded-full bg-crimson text-surface text-[10px] font-bold flex items-center justify-center tabular-nums">
                                    {unreadNotifications > 99 ? "99+" : unreadNotifications}
                                </span>
                            )}
                        </button>

                        {popover === "notifications" && (
                            <div className="absolute right-0 top-[calc(100%+8px)] z-50 w-[320px] max-w-[calc(100vw-24px)] bg-surface border border-rule rounded-2xl shadow-popover p-3.5">
                                <div className="flex items-center justify-between mb-2.5">
                                    <strong className="text-sm font-bold text-ink">Notifications</strong>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setPopover(null);
                                            onNavigate("notifications");
                                        }}
                                        className="text-xs font-semibold text-terracotta-text hover:underline bg-transparent border-0 cursor-pointer"
                                    >
                                        See All
                                    </button>
                                </div>
                                {recentNotifications.length > 0 ? (
                                    <div className="flex flex-col gap-1">
                                        {recentNotifications.slice(0, 5).map(n => (
                                            <button
                                                key={n.id}
                                                type="button"
                                                onClick={() => {
                                                    setPopover(null);
                                                    onMarkNotificationRead(n);
                                                }}
                                                className={`flex items-start gap-2.5 w-full text-left p-2 rounded-xl cursor-pointer transition-colors ${
                                                    n.is_read ? "hover:bg-field" : "bg-cobalt-soft/50 hover:bg-cobalt-soft"
                                                }`}
                                            >
                                                <Avatar name={n.actor_name} src={n.actor_profile_picture} size="xs" />
                                                <div className="flex-1 min-w-0">
                                                    <p className="text-xs text-ink m-0 leading-snug line-clamp-2">{n.message}</p>
                                                    <span className="text-[11px] text-ink-muted">{formatRelativeTime(n.created_at)}</span>
                                                </div>
                                                {!n.is_read && <span className="w-2 h-2 rounded-full bg-crimson mt-1.5 shrink-0" />}
                                            </button>
                                        ))}
                                    </div>
                                ) : (
                                    <p className="text-xs text-ink-muted m-0 py-2">All caught up.</p>
                                )}
                            </div>
                        )}
                    </div>

                    {/* 4. Avatar + Caret Menu */}
                    <div className="relative pl-1">
                        <button
                            type="button"
                            aria-label="Account menu"
                            aria-expanded={popover === "account"}
                            onClick={() => setPopover(p => (p === "account" ? null : "account"))}
                            className="btn-press inline-flex items-center gap-1.5 p-1 pr-2 rounded-full hover:bg-field cursor-pointer"
                        >
                            <Avatar
                                name={user.fullName}
                                src={user.profilePicture}
                                size="sm"
                                online={Boolean(user.preferences?.presence)}
                            />
                            <CaretDown size={13} className="text-ink-muted hidden sm:block" />
                        </button>

                        {popover === "account" && (
                            <div className="absolute right-0 top-[calc(100%+8px)] z-50 w-[224px] bg-surface border border-rule rounded-2xl shadow-popover p-2">
                                <div className="px-3 py-2 border-b border-rule mb-1">
                                    <div className="text-sm font-bold text-ink truncate">{user.fullName || "Student"}</div>
                                    <div className="text-[11px] font-mono text-ink-muted truncate">
                                        @{user.handle || user.studentId}
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => { setPopover(null); onNavigate("profile", { profileId: user.id }); }}
                                    className="flex items-center gap-2.5 w-full px-3 py-2 rounded-xl text-sm font-medium text-ink hover:bg-field text-left cursor-pointer"
                                >
                                    <UserIcon size={16} className="text-ink-muted" /> My Profile
                                </button>
                                <button
                                    type="button"
                                    onClick={() => { setPopover(null); onNavigate("saved"); }}
                                    className="flex items-center gap-2.5 w-full px-3 py-2 rounded-xl text-sm font-medium text-ink hover:bg-field text-left cursor-pointer"
                                >
                                    <BookmarkSimple size={16} className="text-ink-muted" /> Saved Posts
                                </button>
                                <button
                                    type="button"
                                    onClick={() => { setPopover(null); onOpenSettings(); }}
                                    className="flex items-center gap-2.5 w-full px-3 py-2 rounded-xl text-sm font-medium text-ink hover:bg-field text-left cursor-pointer"
                                >
                                    <GearSix size={16} className="text-ink-muted" /> Settings
                                </button>
                                {user.isAdmin && (
                                    <a
                                        href="/admin/admin.html"
                                        className="flex items-center gap-2.5 w-full px-3 py-2 rounded-xl text-sm font-medium text-ink hover:bg-field no-underline"
                                    >
                                        <ShieldCheck size={16} className="text-ink-muted" /> Admin Panel
                                    </a>
                                )}
                                <a
                                    href="/index.html"
                                    className="flex items-center gap-2.5 w-full px-3 py-2 rounded-xl text-sm font-medium text-ink-2 hover:bg-field no-underline"
                                >
                                    Public Home
                                </a>
                                <div className="my-1 border-t border-rule" />
                                <button
                                    type="button"
                                    onClick={() => { setPopover(null); onLogout(); }}
                                    className="flex items-center gap-2.5 w-full px-3 py-2 rounded-xl text-sm font-semibold text-crimson hover:bg-crimson-soft text-left cursor-pointer"
                                >
                                    <SignOut size={16} /> Sign Out
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Mobile expandable search bar */}
            {mobileSearchOpen && (
                <div className="md:hidden bg-surface border-b border-rule px-3 py-2.5 relative">
                    <input
                        type="search"
                        autoFocus
                        value={query}
                        onFocus={() => setSearchOpen(true)}
                        onChange={e => {
                            setQuery(e.target.value);
                            setSearchOpen(true);
                        }}
                        onKeyDown={handleSearchKeyDown}
                        placeholder="Search people, posts, events, clubs..."
                        aria-label="Search JIS Campus"
                        className="w-full h-[40px] pl-3.5 pr-9 rounded-xl bg-field border border-rule text-sm text-ink"
                    />
                    <button
                        type="button"
                        aria-label="Close search"
                        onClick={() => { setMobileSearchOpen(false); setSearchOpen(false); }}
                        className="absolute right-5 top-1/2 -translate-y-1/2 text-ink-muted cursor-pointer"
                    >
                        <X size={16} />
                    </button>
                    {renderSearchDropdown()}
                </div>
            )}
        </header>
    );
}
