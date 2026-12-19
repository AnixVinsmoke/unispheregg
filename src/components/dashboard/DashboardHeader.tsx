import React, { useEffect, useRef, useState } from "react";
import {
    Bell,
    ChevronDown,
    LogOut,
    Menu,
    MessageCircle,
    Monitor,
    Moon,
    Search,
    Settings,
    ShieldCheck,
    Sun,
    User as UserIcon,
    UserPlus
} from "lucide-react";
import { formatRelativeTime } from "../../lib/api";
import { useTheme } from "../../lib/useTheme";
import type { NotificationItem, PersonSummary, User } from "../../lib/types";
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
    onOpenCommandPalette: () => void;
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
    onOpenCommandPalette,
    onOpenSettings,
    onRespondRequest,
    onMarkNotificationRead,
    onLogout
}: Props) {
    const { mode, resolved, cycleMode } = useTheme();
    const [popover, setPopover] = useState<PopoverKind>(null);
    const headerRef = useRef<HTMLElement | null>(null);

    useEffect(() => {
        const handleOutside = (e: MouseEvent) => {
            if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
                setPopover(null);
            }
        };
        document.addEventListener("mousedown", handleOutside);
        return () => document.removeEventListener("mousedown", handleOutside);
    }, []);

    const ThemeIcon = mode === "system" ? Monitor : resolved === "dark" ? Moon : Sun;
    const themeLabel = mode === "system" ? "System theme" : mode === "dark" ? "Dark theme" : "Light theme";

    return (
        <header
            ref={headerRef}
            className="sticky top-0 z-40 h-16 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/92 backdrop-blur-md"
        >
            <div className="max-w-[1520px] mx-auto h-full px-2.5 sm:px-5 flex items-center justify-between gap-1.5 sm:gap-3">
                {/* Left: Mobile Drawer Trigger + Brand */}
                <div className="flex items-center gap-2 shrink-0">
                    <button
                        type="button"
                        onClick={onOpenMobileNav}
                        aria-label="Open navigation menu"
                        className="lg:hidden btn-press w-9 h-9 sm:w-10 sm:h-10 rounded-xl border border-[var(--border-subtle)] flex items-center justify-center text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
                    >
                        <Menu size={18} strokeWidth={1.75} />
                    </button>
                    <BrandMark href="/campus.html" compact hideTextOnMobile subtitle={user.isDemo ? (user.isAdmin ? "Demo Admin" : "Demo Student") : undefined} />
                </div>

                {/* Center: Global Search / Command Palette Trigger */}
                <button
                    type="button"
                    onClick={onOpenCommandPalette}
                    aria-label="Open global search and command palette"
                    className="btn-press w-9 h-9 sm:w-auto sm:min-w-0 sm:flex-1 sm:max-w-[460px] sm:h-10 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)]/75 hover:bg-[var(--bg-subtle)] px-0 sm:px-3.5 flex items-center justify-center sm:justify-between gap-2 text-left transition-colors cursor-pointer shrink-0 sm:shrink"
                >
                    <span className="flex items-center gap-2 min-w-0 text-[13px] text-[var(--ink-muted)]">
                        <Search size={15} strokeWidth={1.75} className="shrink-0" />
                        <span className="truncate hidden sm:inline">Search students, clubs, events, posts…</span>
                    </span>
                    <kbd className="hidden md:inline-flex items-center px-1.5 py-0.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[11px] font-mono text-[var(--ink-muted)] shrink-0">
                        Ctrl K
                    </kbd>
                </button>

                {/* Right: Theme + Requests + Messages + Notifications + Account */}
                <div className="flex items-center gap-1 sm:gap-1.5 shrink-0 relative">
                    <button
                        type="button"
                        onClick={cycleMode}
                        title={`${themeLabel} (click to switch)`}
                        aria-label={`Theme: ${themeLabel}`}
                        className="btn-press w-9 h-9 sm:w-10 sm:h-10 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)] flex items-center justify-center cursor-pointer"
                    >
                        <ThemeIcon size={17} strokeWidth={1.75} />
                    </button>

                    <button
                        type="button"
                        onClick={() => setPopover(p => (p === "requests" ? null : "requests"))}
                        aria-label="Friend requests"
                        className="relative btn-press w-10 h-10 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)] hidden sm:flex items-center justify-center cursor-pointer"
                    >
                        <UserPlus size={17} strokeWidth={1.75} />
                        {pendingRequests > 0 && (
                            <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[var(--accent-primary)] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                                {pendingRequests}
                            </span>
                        )}
                    </button>

                    <button
                        type="button"
                        onClick={onOpenMessagesDrawer}
                        aria-label="Open messages drawer"
                        className="relative btn-press w-9 h-9 sm:w-10 sm:h-10 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)] flex items-center justify-center cursor-pointer"
                    >
                        <MessageCircle size={17} strokeWidth={1.75} />
                        {unreadMessages > 0 && (
                            <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[var(--accent-primary)] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                                {unreadMessages}
                            </span>
                        )}
                    </button>

                    <button
                        type="button"
                        onClick={() => setPopover(p => (p === "notifications" ? null : "notifications"))}
                        aria-label="Notifications"
                        className="relative btn-press w-9 h-9 sm:w-10 sm:h-10 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)] flex items-center justify-center cursor-pointer"
                    >
                        <Bell size={17} strokeWidth={1.75} />
                        {unreadNotifications > 0 && (
                            <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                                {unreadNotifications}
                            </span>
                        )}
                    </button>

                    <button
                        type="button"
                        onClick={() => setPopover(p => (p === "account" ? null : "account"))}
                        aria-label="Account menu"
                        className="btn-press h-9 sm:h-10 pl-1.5 pr-1.5 sm:pr-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:bg-[var(--bg-subtle)] flex items-center gap-2 cursor-pointer"
                    >
                        <Avatar src={user.profilePicture} name={user.fullName} size="xs" />
                        <ChevronDown size={14} className="text-[var(--ink-muted)] hidden sm:block" />
                    </button>

                    {/* Requests Popover */}
                    {popover === "requests" && (
                        <div className="absolute right-0 top-12 w-[320px] rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-[var(--shadow-float)] p-4 z-50">
                            <div className="flex items-center justify-between mb-3">
                                <span className="font-display text-sm font-semibold text-[var(--ink-primary)]">Friend Requests</span>
                                <button
                                    type="button"
                                    onClick={() => { setPopover(null); onNavigate("friends"); }}
                                    className="text-xs font-medium text-[var(--accent-ink)] hover:underline cursor-pointer"
                                >
                                    See all
                                </button>
                            </div>
                            {recentRequests.length === 0 ? (
                                <p className="text-xs text-[var(--ink-muted)] m-0 py-3 text-center">No pending requests.</p>
                            ) : (
                                <div className="space-y-2.5">
                                    {recentRequests.slice(0, 4).map(r => (
                                        <div key={r.id} className="flex items-center justify-between gap-2">
                                            <div className="flex items-center gap-2 min-w-0">
                                                <Avatar src={r.profile_picture} name={r.full_name} size="xs" />
                                                <div className="min-w-0">
                                                    <p className="text-xs font-semibold text-[var(--ink-primary)] m-0 truncate">{r.full_name}</p>
                                                    <p className="text-[11px] text-[var(--ink-muted)] m-0 truncate">{r.department || "JIS Student"}</p>
                                                </div>
                                            </div>
                                            <div className="flex items-center gap-1">
                                                <button
                                                    type="button"
                                                    onClick={() => onRespondRequest(r.id, "accept")}
                                                    className="px-2 py-1 rounded-lg bg-[var(--accent-primary)] text-white text-[11px] font-semibold cursor-pointer"
                                                >
                                                    Accept
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => onRespondRequest(r.id, "decline")}
                                                    className="px-2 py-1 rounded-lg border border-[var(--border-subtle)] text-[11px] text-[var(--ink-secondary)] cursor-pointer"
                                                >
                                                    Decline
                                                </button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}

                    {/* Notifications Popover */}
                    {popover === "notifications" && (
                        <div className="absolute right-0 top-12 w-[340px] rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-[var(--shadow-float)] p-4 z-50">
                            <div className="flex items-center justify-between mb-3">
                                <span className="font-display text-sm font-semibold text-[var(--ink-primary)]">Notifications</span>
                                <button
                                    type="button"
                                    onClick={() => { setPopover(null); onNavigate("notifications"); }}
                                    className="text-xs font-medium text-[var(--accent-ink)] hover:underline cursor-pointer"
                                >
                                    View all
                                </button>
                            </div>
                            {recentNotifications.length === 0 ? (
                                <p className="text-xs text-[var(--ink-muted)] m-0 py-3 text-center">You are all caught up.</p>
                            ) : (
                                <div className="space-y-1.5 max-h-[300px] overflow-y-auto">
                                    {recentNotifications.slice(0, 6).map(n => (
                                        <button
                                            key={n.id}
                                            type="button"
                                            onClick={() => { onMarkNotificationRead(n); setPopover(null); }}
                                            className={`w-full flex items-start gap-2.5 p-2 rounded-xl text-left cursor-pointer ${
                                                n.is_read ? "hover:bg-[var(--bg-subtle)]" : "bg-[var(--accent-soft)]/50"
                                            }`}
                                        >
                                            <Avatar src={n.actor_profile_picture} name={n.actor_name} size="xs" />
                                            <div className="min-w-0 flex-1">
                                                <p className="text-xs text-[var(--ink-primary)] m-0">{n.message}</p>
                                                <p className="text-[11px] text-[var(--ink-muted)] m-0 mt-0.5">{formatRelativeTime(n.created_at)}</p>
                                            </div>
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}

                    {/* Account Popover */}
                    {popover === "account" && (
                        <div className="absolute right-0 top-12 w-[240px] rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-[var(--shadow-float)] p-2 z-50">
                            <div className="px-3 py-2 border-b border-[var(--border-subtle)] mb-1">
                                <p className="text-sm font-semibold text-[var(--ink-primary)] m-0 truncate">{user.fullName}</p>
                                <p className="text-xs text-[var(--ink-muted)] m-0 truncate">{user.email}</p>
                            </div>
                            <button
                                type="button"
                                onClick={() => { setPopover(null); onNavigate("profile", { profileId: user.id }); }}
                                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
                            >
                                <UserIcon size={15} /> My Profile
                            </button>
                            <button
                                type="button"
                                onClick={() => { setPopover(null); onOpenSettings(); }}
                                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
                            >
                                <Settings size={15} /> Settings
                            </button>
                            {user.isAdmin && (
                                <a
                                    href="/admin/"
                                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)] no-underline"
                                >
                                    <ShieldCheck size={15} /> Admin Console
                                </a>
                            )}
                            <button
                                type="button"
                                onClick={() => { setPopover(null); onLogout(); }}
                                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-red-500 hover:bg-red-500/10 cursor-pointer"
                            >
                                <LogOut size={15} /> Sign Out
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </header>
    );
}
