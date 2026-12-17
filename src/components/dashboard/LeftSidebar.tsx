import React from "react";
import { motion } from "motion/react";
import {
    Bell,
    Bookmark,
    Calendar,
    Compass,
    FileText,
    HelpCircle,
    Image as ImageIcon,
    LayoutGrid,
    LogOut,
    MessageCircle,
    PanelLeftClose,
    PanelLeftOpen,
    Settings,
    ShieldCheck,
    ShoppingBag,
    Sparkles,
    User as UserIcon,
    Users,
    Video
} from "lucide-react";
import type { User } from "../../lib/types";
import { Avatar } from "../ui";

export type DashboardView =
    | "feed"
    | "explore"
    | "friends"
    | "events"
    | "videos"
    | "photos"
    | "files"
    | "marketplace"
    | "clubs"
    | "lost-found"
    | "saved"
    | "notifications"
    | "messages"
    | "profile";

interface Props {
    user: User;
    view: DashboardView;
    profileUserId: number | null;
    pendingRequests: number;
    unreadNotifications?: number;
    unreadMessages?: number;
    onNavigate: (view: DashboardView, opts?: { profileId?: number }) => void;
    onOpenSettings: () => void;
    onLogout: () => void;
    compact?: boolean;
    onToggleCompact?: () => void;
}

interface NavItemDef {
    id: DashboardView;
    label: string;
    icon: React.ComponentType<{ size?: number; strokeWidth?: number; className?: string }>;
    badge?: number;
}

export function LeftSidebar({
    user,
    view,
    profileUserId,
    pendingRequests,
    unreadNotifications = 0,
    unreadMessages = 0,
    onNavigate,
    onOpenSettings,
    onLogout,
    compact = false,
    onToggleCompact
}: Props) {
    const primaryItems: NavItemDef[] = [
        { id: "feed", label: "Feed", icon: LayoutGrid },
        { id: "explore", label: "Explore", icon: Compass },
        { id: "friends", label: "Friends", icon: Users, badge: pendingRequests },
        { id: "messages", label: "Messages", icon: MessageCircle, badge: unreadMessages },
        { id: "notifications", label: "Notifications", icon: Bell, badge: unreadNotifications }
    ];

    const campusItems: NavItemDef[] = [
        { id: "clubs", label: "Clubs", icon: Sparkles },
        { id: "events", label: "Events", icon: Calendar },
        { id: "marketplace", label: "Marketplace", icon: ShoppingBag },
        { id: "lost-found", label: "Lost & Found", icon: HelpCircle }
    ];

    const libraryItems: NavItemDef[] = [
        { id: "videos", label: "Videos", icon: Video },
        { id: "photos", label: "Photos", icon: ImageIcon },
        { id: "files", label: "Files", icon: FileText },
        { id: "saved", label: "Saved", icon: Bookmark }
    ];

    const renderNavButton = (item: NavItemDef) => {
        const active = view === item.id;
        const Icon = item.icon;
        return (
            <button
                key={item.id}
                type="button"
                title={compact ? item.label : undefined}
                aria-current={active ? "page" : undefined}
                onClick={() => onNavigate(item.id)}
                className={`btn-press relative w-full flex items-center ${
                    compact ? "justify-center px-2" : "justify-between px-3"
                } h-10 rounded-xl text-[14px] transition-colors cursor-pointer ${
                    active
                        ? "bg-[var(--accent-soft)] text-[var(--accent-ink)] font-semibold"
                        : "text-[var(--ink-secondary)] font-medium hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)]"
                }`}
            >
                {active && (
                    <motion.span
                        layoutId="jis-active-nav"
                        transition={{ type: "spring", stiffness: 420, damping: 34 }}
                        className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r-full bg-[var(--accent-primary)]"
                    />
                )}
                <span className="flex items-center gap-3 min-w-0">
                    <Icon size={18} strokeWidth={active ? 2 : 1.75} className="shrink-0" />
                    {!compact && <span className="truncate">{item.label}</span>}
                </span>
                {!compact && item.badge !== undefined && item.badge > 0 && (
                    <span className="ml-2 px-1.5 min-w-[20px] h-5 rounded-full bg-[var(--accent-primary)] text-white text-[11px] font-semibold inline-flex items-center justify-center tabular-nums">
                        {item.badge > 99 ? "99+" : item.badge}
                    </span>
                )}
                {compact && item.badge !== undefined && item.badge > 0 && (
                    <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[var(--accent-primary)]" />
                )}
            </button>
        );
    };

    const renderGroup = (title: string, items: NavItemDef[]) => (
        <div className="space-y-0.5">
            {!compact && (
                <div className="px-3 pt-2 pb-1 text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--ink-muted)]">
                    {title}
                </div>
            )}
            {items.map(renderNavButton)}
        </div>
    );

    const isSelfProfile = view === "profile" && (!profileUserId || profileUserId === user.id);

    return (
        <aside className="flex flex-col h-full justify-between gap-4 py-3">
            <div className="space-y-3">
                {/* User Identity Card + Collapse Toggle */}
                <div className={`jis-card rounded-2xl p-2.5 flex items-center ${compact ? "justify-center" : "justify-between gap-2"}`}>
                    <button
                        type="button"
                        onClick={() => onNavigate("profile", { profileId: user.id })}
                        title={compact ? user.fullName || "My Profile" : undefined}
                        className="flex items-center gap-2.5 min-w-0 text-left cursor-pointer"
                    >
                        <Avatar src={user.profilePicture} name={user.fullName} size="sm" />
                        {!compact && (
                            <div className="min-w-0">
                                <p className="text-[13px] font-semibold text-[var(--ink-primary)] m-0 truncate">
                                    {user.fullName || "JIS Student"}
                                </p>
                                <p className="text-[11px] text-[var(--ink-muted)] m-0 truncate">
                                    {user.department || user.course || "JIS University"}
                                </p>
                            </div>
                        )}
                    </button>
                    {onToggleCompact && !compact && (
                        <button
                            type="button"
                            onClick={onToggleCompact}
                            aria-label="Collapse sidebar"
                            title="Collapse sidebar"
                            className="p-1.5 rounded-lg text-[var(--ink-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)] cursor-pointer shrink-0"
                        >
                            <PanelLeftClose size={16} strokeWidth={1.75} />
                        </button>
                    )}
                </div>

                {onToggleCompact && compact && (
                    <button
                        type="button"
                        onClick={onToggleCompact}
                        aria-label="Expand sidebar"
                        title="Expand sidebar"
                        className="w-full h-9 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] flex items-center justify-center text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] cursor-pointer"
                    >
                        <PanelLeftOpen size={16} strokeWidth={1.75} />
                    </button>
                )}

                <nav aria-label="Primary campus navigation" className="space-y-3">
                    {renderGroup("Primary", primaryItems)}
                    {renderGroup("Campus", campusItems)}
                    {renderGroup("Library", libraryItems)}
                </nav>
            </div>

            {/* Personal / Bottom Controls */}
            <div className="pt-3 border-t border-[var(--border-subtle)] space-y-0.5">
                <button
                    type="button"
                    title={compact ? "My Profile" : undefined}
                    onClick={() => onNavigate("profile", { profileId: user.id })}
                    className={`btn-press w-full flex items-center ${
                        compact ? "justify-center px-2" : "gap-3 px-3"
                    } h-10 rounded-xl text-[14px] cursor-pointer ${
                        isSelfProfile
                            ? "bg-[var(--accent-soft)] text-[var(--accent-ink)] font-semibold"
                            : "text-[var(--ink-secondary)] font-medium hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)]"
                    }`}
                >
                    <UserIcon size={18} strokeWidth={1.75} className="shrink-0" />
                    {!compact && <span className="truncate">My Profile</span>}
                </button>

                <button
                    type="button"
                    title={compact ? "Settings" : undefined}
                    onClick={onOpenSettings}
                    className={`btn-press w-full flex items-center ${
                        compact ? "justify-center px-2" : "gap-3 px-3"
                    } h-10 rounded-xl text-[14px] text-[var(--ink-secondary)] font-medium hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)] cursor-pointer`}
                >
                    <Settings size={18} strokeWidth={1.75} className="shrink-0" />
                    {!compact && <span className="truncate">Settings</span>}
                </button>

                {user.isAdmin && (
                    <a
                        href="/admin/"
                        title={compact ? "Admin Console" : undefined}
                        className={`btn-press w-full flex items-center ${
                            compact ? "justify-center px-2" : "gap-3 px-3"
                        } h-10 rounded-xl text-[14px] text-[var(--ink-secondary)] font-medium hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)] no-underline`}
                    >
                        <ShieldCheck size={18} strokeWidth={1.75} className="shrink-0" />
                        {!compact && <span className="truncate">Admin Console</span>}
                    </a>
                )}

                <button
                    type="button"
                    title={compact ? "Sign Out" : undefined}
                    onClick={onLogout}
                    className={`btn-press w-full flex items-center ${
                        compact ? "justify-center px-2" : "gap-3 px-3"
                    } h-10 rounded-xl text-[14px] text-red-500 font-medium hover:bg-red-500/10 cursor-pointer`}
                >
                    <LogOut size={18} strokeWidth={1.75} className="shrink-0" />
                    {!compact && <span className="truncate">Sign Out</span>}
                </button>
            </div>
        </aside>
    );
}
