import React from "react";
import {
    BookmarkSimple,
    CalendarBlank,
    Compass,
    FileText,
    GearSix,
    Image as ImageIcon,
    ShieldCheck,
    ShoppingBag,
    SignOut,
    SquaresFour,
    User as UserIcon,
    Users,
    UsersThree,
    VideoCamera
} from "@phosphor-icons/react";
import type { User } from "../../lib/types";
import { Avatar } from "../ui";

export type DashboardView =
    | "feed"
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
    onNavigate: (view: DashboardView, opts?: { profileId?: number }) => void;
    onOpenSettings: () => void;
    onLogout: () => void;
    compact?: boolean;
}

export function LeftSidebar({
    user,
    view,
    profileUserId,
    pendingRequests,
    onNavigate,
    onOpenSettings,
    onLogout,
    compact = false
}: Props) {
    // Primary group in exact reference order: Feed, Friends, Events, Watch Videos, Photos, Files, Marketplace
    const primaryItems: Array<{ id: DashboardView; label: string; icon: (act: boolean) => React.ReactNode; badge?: number }> = [
        { id: "feed", label: "Feed", icon: a => <SquaresFour size={19} weight={a ? "fill" : "regular"} /> },
        { id: "friends", label: "Friends", icon: a => <Users size={19} weight={a ? "fill" : "regular"} />, badge: pendingRequests },
        { id: "events", label: "Events", icon: a => <CalendarBlank size={19} weight={a ? "fill" : "regular"} /> },
        { id: "videos", label: "Watch Videos", icon: a => <VideoCamera size={19} weight={a ? "fill" : "regular"} /> },
        { id: "photos", label: "Photos", icon: a => <ImageIcon size={19} weight={a ? "fill" : "regular"} /> },
        { id: "files", label: "Files", icon: a => <FileText size={19} weight={a ? "fill" : "regular"} /> },
        { id: "marketplace", label: "Marketplace", icon: a => <ShoppingBag size={19} weight={a ? "fill" : "regular"} /> }
    ];

    const campusItems: Array<{ id: DashboardView; label: string; icon: (act: boolean) => React.ReactNode }> = [
        { id: "clubs", label: "Clubs", icon: a => <UsersThree size={18} weight={a ? "fill" : "regular"} /> },
        { id: "lost-found", label: "Lost & Found", icon: a => <Compass size={18} weight={a ? "fill" : "regular"} /> },
        { id: "saved", label: "Saved", icon: a => <BookmarkSimple size={18} weight={a ? "fill" : "regular"} /> },
        { id: "profile", label: "My Profile", icon: a => <UserIcon size={18} weight={a ? "fill" : "regular"} /> }
    ];

    const renderNavButton = (item: { id: DashboardView; label: string; icon: (act: boolean) => React.ReactNode; badge?: number }) => {
        const isAct =
            item.id === "profile"
                ? view === "profile" && profileUserId === user.id
                : view === item.id;

        return (
            <button
                key={item.id}
                type="button"
                title={compact ? item.label : undefined}
                aria-current={isAct ? "page" : undefined}
                onClick={() =>
                    item.id === "profile"
                        ? onNavigate("profile", { profileId: user.id })
                        : onNavigate(item.id)
                }
                className={`btn-press relative flex items-center ${
                    compact ? "justify-center px-2" : "gap-3 px-3.5"
                } w-full min-h-[40px] rounded-xl text-[0.875rem] text-left cursor-pointer transition-colors ${
                    isAct
                        ? "bg-field text-cobalt font-semibold"
                        : "text-ink-2 font-medium hover:bg-field/70 hover:text-ink"
                }`}
            >
                {isAct && (
                    <span
                        aria-hidden="true"
                        className="absolute -left-3.5 top-2 bottom-2 w-[3.5px] rounded-r-full bg-cobalt"
                    />
                )}
                <span className={isAct ? "text-cobalt" : "text-ink-muted"}>{item.icon(isAct)}</span>
                {!compact && <span className="truncate">{item.label}</span>}
                {!compact && item.badge ? (
                    <span className="ml-auto min-w-[18px] h-[18px] px-1.5 rounded-full bg-crimson text-surface text-[10px] font-bold inline-flex items-center justify-center tabular-nums">
                        {item.badge > 99 ? "99+" : item.badge}
                    </span>
                ) : null}
            </button>
        );
    };

    return (
        <div className="flex flex-col justify-between h-full py-4 px-3.5 overflow-y-auto no-scrollbar">
            <div className="flex flex-col gap-4">
                {/* Compact Identity Card */}
                <button
                    type="button"
                    onClick={() => onNavigate("profile", { profileId: user.id })}
                    className={`flex items-center ${
                        compact ? "justify-center p-1.5" : "gap-2.5 p-2.5"
                    } w-full text-left rounded-2xl bg-field/90 hover:bg-paper-warm/80 cursor-pointer transition-colors`}
                >
                    <Avatar
                        name={user.fullName}
                        src={user.profilePicture}
                        size="md"
                        online={Boolean(user.preferences?.presence)}
                    />
                    {!compact && (
                        <div className="min-w-0">
                            <p className="text-[0.85rem] font-bold text-ink m-0 truncate leading-tight">
                                {user.fullName || "Student"}
                            </p>
                            <p className="text-[11px] text-ink-muted m-0 mt-0.5 truncate">
                                @{user.handle || user.studentId}
                            </p>
                        </div>
                    )}
                </button>

                {/* Primary Reference Navigation */}
                <nav className="flex flex-col gap-0.5" aria-label="Primary campus navigation">
                    {primaryItems.map(renderNavButton)}
                </nav>

                {/* Second Compact Campus Group */}
                <div className="pt-3 border-t border-rule flex flex-col gap-0.5">
                    {campusItems.map(renderNavButton)}
                    {user.isAdmin && (
                        <a
                            href="/admin/admin.html"
                            title={compact ? "Admin" : undefined}
                            className={`btn-press flex items-center ${
                                compact ? "justify-center px-2" : "gap-3 px-3.5"
                            } w-full min-h-[38px] rounded-xl text-[0.875rem] font-medium text-ink-2 no-underline hover:bg-field/70 hover:text-ink`}
                        >
                            <ShieldCheck size={18} className="text-ink-muted" />
                            {!compact && <span>Admin</span>}
                        </a>
                    )}
                </div>
            </div>

            {/* Bottom Pinned Settings & Sign Out */}
            <div className="pt-3 mt-4 border-t border-rule flex flex-col gap-0.5">
                <button
                    type="button"
                    title={compact ? "Settings" : undefined}
                    onClick={onOpenSettings}
                    className={`btn-press flex items-center ${
                        compact ? "justify-center px-2" : "gap-3 px-3.5"
                    } w-full min-h-[38px] rounded-xl text-sm font-medium text-ink-2 hover:bg-field hover:text-ink text-left cursor-pointer`}
                >
                    <GearSix size={18} className="text-ink-muted" />
                    {!compact && <span>Settings</span>}
                </button>
                <button
                    type="button"
                    title={compact ? "Sign Out" : undefined}
                    onClick={onLogout}
                    className={`btn-press flex items-center ${
                        compact ? "justify-center px-2" : "gap-3 px-3.5"
                    } w-full min-h-[38px] rounded-xl text-sm font-medium text-crimson hover:bg-crimson-soft text-left cursor-pointer`}
                >
                    <SignOut size={18} />
                    {!compact && <span>Sign Out</span>}
                </button>
            </div>
        </div>
    );
}
