import {
    ArrowRight,
    Check,
    Sparkle,
    UserPlus,
    X
} from "@phosphor-icons/react";
import { computeCompletion, formatEventDateParts, MISSING_FIELD_LABELS } from "../../lib/api";
import type { CampusEvent, PersonSummary, User } from "../../lib/types";
import { Avatar } from "../ui";
import type { DashboardView } from "./LeftSidebar";

interface Props {
    user: User;
    incomingRequests: PersonSummary[];
    suggestions: PersonSummary[];
    upcomingEvents: CampusEvent[];
    friendsCount: number;
    busyIds: Record<string, boolean>;
    onNavigate: (view: DashboardView, opts?: { profileId?: number }) => void;
    onUpdateProfile: (focusField?: string) => void;
    onRespondRequest: (userId: number, action: "accept" | "decline") => void;
    onSendRequest: (userId: number) => void;
    onRsvp: (ev: CampusEvent) => void;
}

export function InnerRightColumn({
    user,
    incomingRequests,
    suggestions,
    upcomingEvents,
    friendsCount,
    busyIds,
    onNavigate,
    onUpdateProfile,
    onRespondRequest,
    onSendRequest,
    onRsvp
}: Props) {
    const completion = computeCompletion(user);
    const isFullyComplete = completion.percent >= 100;
    const firstMissing = completion.missingFields[0];
    const missingHint = firstMissing
        ? `Add your ${MISSING_FIELD_LABELS[firstMissing]}${
            completion.missingFields.length > 1
                ? ` + ${completion.missingFields.length - 1} more`
                : ""
        }`
        : "Your JIS Campus profile is complete";

    const showingIncoming = incomingRequests.length > 0;
    const requestList = showingIncoming ? incomingRequests.slice(0, 3) : suggestions.slice(0, 3);

    return (
        <div className="flex flex-col gap-4">
            {/* 1. PROFILE COMPLETION / SUMMARY CARD (matches reference top card) */}
            <div className="bg-surface rounded-2xl border border-rule shadow-card p-5 text-center">
                <div className="relative inline-flex mx-auto">
                    <Avatar
                        name={user.fullName}
                        src={user.profilePicture}
                        size="xl"
                    />
                    <span
                        aria-hidden="true"
                        className="absolute -bottom-0.5 -right-0.5 w-7 h-7 rounded-full bg-surface border border-rule flex items-center justify-center text-terracotta shadow-xs"
                    >
                        <Sparkle size={15} weight="fill" />
                    </span>
                </div>

                {!isFullyComplete ? (
                    <>
                        <h3 className="text-[1.02rem] font-bold text-ink m-0 mt-3.5 tracking-[-0.015em]">
                            Update Your Profile
                        </h3>
                        <p className="text-xs text-ink-muted mt-1 mb-0 leading-relaxed">
                            {missingHint}
                        </p>

                        <div className="mt-4">
                            <div className="w-full h-2.5 rounded-full bg-field overflow-hidden">
                                <div
                                    className="h-full rounded-full progress-stripe transition-all duration-300"
                                    style={{ width: `${Math.max(12, completion.percent)}%` }}
                                    role="progressbar"
                                    aria-valuenow={completion.percent}
                                    aria-valuemin={0}
                                    aria-valuemax={100}
                                    aria-label="Profile completion"
                                />
                            </div>
                        </div>

                        <button
                            type="button"
                            onClick={() => onUpdateProfile(firstMissing)}
                            className="btn-press mt-4 w-full min-h-[42px] px-4 rounded-xl bg-cobalt text-[0.82rem] font-semibold text-surface hover:bg-cobalt-hover flex items-center justify-between cursor-pointer"
                        >
                            <span>Update Now</span>
                            <span className="w-6 h-6 rounded-full bg-surface/15 inline-flex items-center justify-center">
                                <ArrowRight size={13} weight="bold" />
                            </span>
                        </button>
                    </>
                ) : (
                    <>
                        <h3 className="text-[1rem] font-bold text-ink m-0 mt-3.5 truncate">
                            {user.fullName || "JIS Student"}
                        </h3>
                        <p className="text-xs text-ink-muted mt-0.5 mb-0 truncate">
                            {[user.department, user.course].filter(Boolean).join(" · ") || "JIS University"}
                        </p>
                        <div className="mt-3.5 pt-3 border-t border-rule grid grid-cols-2 gap-2 text-center">
                            <div className="bg-field rounded-xl py-2">
                                <strong className="block text-sm font-bold text-ink tabular-nums">{friendsCount}</strong>
                                <span className="text-[11px] text-ink-muted">Friends</span>
                            </div>
                            <div className="bg-field rounded-xl py-2">
                                <strong className="block text-sm font-bold text-forest tabular-nums">100%</strong>
                                <span className="text-[11px] text-ink-muted">Profile</span>
                            </div>
                        </div>
                        <button
                            type="button"
                            onClick={() => onNavigate("profile", { profileId: user.id })}
                            className="btn-press mt-3.5 w-full min-h-[38px] px-4 rounded-xl bg-cobalt text-xs font-semibold text-surface hover:bg-cobalt-hover cursor-pointer"
                        >
                            View Profile
                        </button>
                    </>
                )}
            </div>

            {/* 2. FRIEND REQUEST CARD (matches reference middle card) */}
            <div className="bg-surface rounded-2xl border border-rule shadow-card p-5">
                <div className="flex items-center justify-between mb-3.5">
                    <h3 className="text-[0.94rem] font-bold text-ink m-0">
                        {showingIncoming ? "Friend Request" : "People You May Know"}
                    </h3>
                    <button
                        type="button"
                        onClick={() => onNavigate("friends")}
                        className="text-xs font-semibold text-terracotta-text hover:underline bg-transparent border-0 cursor-pointer"
                    >
                        See All
                    </button>
                </div>

                {requestList.length > 0 ? (
                    <div className="flex flex-col gap-3">
                        {requestList.map(person => (
                            <div key={person.id} className="flex items-center gap-2.5 min-w-0">
                                <button
                                    type="button"
                                    onClick={() => onNavigate("profile", { profileId: person.id })}
                                    className="bg-transparent border-0 p-0 cursor-pointer shrink-0"
                                >
                                    <Avatar name={person.full_name} src={person.profile_picture} size="sm" />
                                </button>
                                <button
                                    type="button"
                                    onClick={() => onNavigate("profile", { profileId: person.id })}
                                    className="flex-1 min-w-0 text-left bg-transparent border-0 p-0 cursor-pointer"
                                >
                                    <strong className="block text-[0.82rem] font-semibold text-ink truncate">
                                        {person.full_name || "JIS Student"}
                                    </strong>
                                    <span className="block text-[11px] text-ink-muted truncate">
                                        {person.mutual_count > 0
                                            ? `${person.mutual_count} mutual ${person.mutual_count === 1 ? "friend" : "friends"}`
                                            : person.department || "JIS University"}
                                    </span>
                                </button>

                                {showingIncoming ? (
                                    <div className="flex items-center gap-1 shrink-0">
                                        <button
                                            type="button"
                                            aria-label={`Accept ${person.full_name || "student"}`}
                                            disabled={Boolean(busyIds[`fr-${person.id}`])}
                                            onClick={() => onRespondRequest(person.id, "accept")}
                                            className="btn-press w-7 h-7 rounded-lg bg-cobalt text-surface hover:bg-cobalt-hover inline-flex items-center justify-center cursor-pointer"
                                        >
                                            <Check size={14} weight="bold" />
                                        </button>
                                        <button
                                            type="button"
                                            aria-label={`Decline ${person.full_name || "student"}`}
                                            disabled={Boolean(busyIds[`fr-${person.id}`])}
                                            onClick={() => onRespondRequest(person.id, "decline")}
                                            className="btn-press w-7 h-7 rounded-lg bg-field text-ink-2 hover:bg-paper-warm hover:text-ink inline-flex items-center justify-center cursor-pointer"
                                        >
                                            <X size={14} weight="bold" />
                                        </button>
                                    </div>
                                ) : (
                                    <button
                                        type="button"
                                        aria-label={`Add ${person.full_name || "student"}`}
                                        disabled={Boolean(busyIds[`fr-${person.id}`])}
                                        onClick={() => onSendRequest(person.id)}
                                        className="btn-press shrink-0 inline-flex items-center gap-1 min-h-[28px] px-2.5 rounded-lg bg-cobalt-soft text-cobalt hover:bg-cobalt hover:text-surface text-[11px] font-semibold cursor-pointer"
                                    >
                                        <UserPlus size={13} /> Add
                                    </button>
                                )}
                            </div>
                        ))}
                    </div>
                ) : (
                    <p className="text-xs text-ink-muted m-0">No pending requests right now.</p>
                )}
            </div>

            {/* 3. UPCOMING CAMPUS EVENTS (below anchors) */}
            <div className="bg-surface rounded-2xl border border-rule shadow-card p-5">
                <div className="flex items-center justify-between mb-3.5">
                    <h3 className="text-[0.94rem] font-bold text-ink m-0">Upcoming Events</h3>
                    <button
                        type="button"
                        onClick={() => onNavigate("events")}
                        className="text-xs font-semibold text-terracotta-text hover:underline bg-transparent border-0 cursor-pointer"
                    >
                        See All
                    </button>
                </div>

                {upcomingEvents.slice(0, 2).length > 0 ? (
                    <div className="flex flex-col gap-3">
                        {upcomingEvents.slice(0, 2).map(ev => {
                            const p = formatEventDateParts(ev.event_date);
                            return (
                                <div key={ev.id} className="flex items-center gap-2.5 min-w-0">
                                    <button
                                        type="button"
                                        onClick={() => onNavigate("events")}
                                        className="w-10 h-10 rounded-xl bg-field border border-rule flex flex-col items-center justify-center shrink-0 font-mono leading-none cursor-pointer"
                                    >
                                        <strong className="text-xs font-bold text-terracotta tabular-nums">{p.day}</strong>
                                        <span className="text-[9px] uppercase text-ink-muted mt-0.5">{p.month}</span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => onNavigate("events")}
                                        className="flex-1 min-w-0 text-left bg-transparent border-0 p-0 cursor-pointer"
                                    >
                                        <strong className="block text-[0.82rem] font-semibold text-ink truncate">
                                            {ev.title}
                                        </strong>
                                        <span className="block text-[11px] text-ink-muted truncate tabular-nums">
                                            {ev.rsvp_count} going{ev.location ? ` · ${ev.location}` : ""}
                                        </span>
                                    </button>
                                    <button
                                        type="button"
                                        aria-pressed={ev.going}
                                        disabled={Boolean(busyIds[`rsvp-${ev.id}`])}
                                        onClick={() => onRsvp(ev)}
                                        className={`btn-press shrink-0 min-h-[28px] px-2.5 rounded-lg text-[11px] font-semibold cursor-pointer ${
                                            ev.going ? "bg-cobalt-soft text-cobalt" : "bg-field text-ink-2 hover:text-ink"
                                        }`}
                                    >
                                        {ev.going ? "Going" : "RSVP"}
                                    </button>
                                </div>
                            );
                        })}
                    </div>
                ) : (
                    <p className="text-xs text-ink-muted m-0">No upcoming events scheduled yet.</p>
                )}
            </div>
        </div>
    );
}
