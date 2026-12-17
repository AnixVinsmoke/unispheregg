import React, { useState } from "react";
import { Calendar, Check, MapPin, Sparkles, UserPlus, X } from "lucide-react";
import { computeCompletion } from "../../lib/api";
import { CampusEvent, Club, PersonSummary, User } from "../../lib/types";
import { Avatar } from "../ui";

export function CampusPulseRail({
    user,
    events,
    clubs,
    friendRequests,
    suggestions,
    onOpenSettings,
    onOpenEvents,
    onOpenFriends,
    onOpenClubs,
    onOpenClubDetail,
    onOpenProfile,
    onAcceptRequest,
    onDeclineRequest,
    onAddFriend,
    onToggleRsvp
}: {
    user: User;
    events: CampusEvent[];
    clubs: Club[];
    friendRequests: PersonSummary[];
    suggestions: PersonSummary[];
    onOpenSettings: () => void;
    onOpenEvents: () => void;
    onOpenFriends: () => void;
    onOpenClubs: () => void;
    onOpenClubDetail: (clubId: number) => void;
    onOpenProfile: (userId: number) => void;
    onAcceptRequest: (userId: number) => void;
    onDeclineRequest: (userId: number) => void;
    onAddFriend: (userId: number) => void;
    onToggleRsvp: (ev: CampusEvent) => void;
}) {
    const completion = computeCompletion(user);
    const [dismissedCompletion, setDismissedCompletion] = useState<boolean>(() => {
        try {
            return sessionStorage.getItem("jis_pulse_completion_dismissed") === "1";
        } catch {
            return false;
        }
    });

    const handleDismissCompletion = () => {
        setDismissedCompletion(true);
        try {
            sessionStorage.setItem("jis_pulse_completion_dismissed", "1");
        } catch {
            // ignore
        }
    };

    const upcomingEvents = events.slice(0, 3);
    const approvedClubs = clubs.filter(c => c.status !== "pending" && c.status !== "rejected").slice(0, 4);

    return (
        <aside className="hidden xl:block">
            <div className="sticky top-[80px] space-y-4">
                <div className="flex items-center justify-between px-1">
                    <div className="flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-[var(--college-lime)] ring-4 ring-[var(--college-lime)]/20" />
                        <h2 className="font-display text-[13px] font-bold uppercase tracking-[0.06em] text-[var(--ink-primary)] m-0">
                            Campus Pulse
                        </h2>
                    </div>
                    <span className="text-[11px] font-mono text-[var(--ink-muted)] tabular-nums">
                        {upcomingEvents.length} ev · {approvedClubs.length} clubs
                    </span>
                </div>

                {/* Tasteful, dismissible Profile Completion */}
                {!dismissedCompletion && completion.percent < 100 && (
                    <section className="jis-card rounded-2xl p-4">
                        <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-2.5 min-w-0">
                                <Avatar src={user.profilePicture} name={user.fullName} size="sm" />
                                <div className="min-w-0">
                                    <p className="text-[13px] font-semibold text-[var(--ink-primary)] m-0 truncate">
                                        Complete your profile
                                    </p>
                                    <p className="text-[12px] text-[var(--ink-muted)] m-0 tabular-nums">
                                        {completion.percent}% · {completion.missingFields[0] ? `Add ${completion.missingFields[0]}` : "Almost ready"}
                                    </p>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={handleDismissCompletion}
                                aria-label="Dismiss profile completion"
                                className="p-1 rounded-lg text-[var(--ink-muted)] hover:text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer shrink-0"
                            >
                                <X size={14} />
                            </button>
                        </div>
                        <div className="mt-3 h-2 w-full rounded-full bg-[var(--bg-subtle)] overflow-hidden">
                            <div
                                className="h-full rounded-full bg-gradient-to-r from-[#5B4BFF] via-[#EC4899] to-[#FF5C35] transition-all duration-300"
                                style={{ width: `${completion.percent}%` }}
                            />
                        </div>
                        <button
                            type="button"
                            onClick={onOpenSettings}
                            className="btn-press mt-3 w-full min-h-[34px] rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)]/70 hover:bg-[var(--bg-subtle)] text-[12px] font-semibold text-[var(--ink-primary)] cursor-pointer"
                        >
                            Update profile
                        </button>
                    </section>
                )}

                {/* Upcoming Events */}
                <section className="jis-card rounded-2xl p-4">
                    <div className="flex items-center justify-between mb-3">
                        <h3 className="font-display text-[14px] font-semibold text-[var(--ink-primary)] m-0">
                            Upcoming Events
                        </h3>
                        <button
                            type="button"
                            onClick={onOpenEvents}
                            className="text-[12px] font-medium text-[var(--accent-ink)] hover:underline cursor-pointer"
                        >
                            See all
                        </button>
                    </div>
                    {upcomingEvents.length === 0 ? (
                        <div className="py-3 text-center">
                            <Calendar size={18} className="mx-auto mb-1.5 text-[var(--ink-muted)]" />
                            <p className="text-[12px] text-[var(--ink-muted)] m-0">No upcoming events scheduled yet.</p>
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {upcomingEvents.map(ev => (
                                <div key={ev.id} className="flex items-start justify-between gap-2.5">
                                    <div className="min-w-0">
                                        <button
                                            type="button"
                                            onClick={onOpenEvents}
                                            className="text-left text-[13px] font-semibold text-[var(--ink-primary)] hover:text-[var(--accent-primary)] truncate block max-w-full cursor-pointer"
                                        >
                                            {ev.title}
                                        </button>
                                        <p className="text-[11px] text-[var(--ink-muted)] m-0 mt-0.5 flex items-center gap-1 truncate">
                                            <Calendar size={11} />
                                            <span>{ev.event_date}{ev.event_time ? ` · ${ev.event_time}` : ""}</span>
                                        </p>
                                        {ev.location && (
                                            <p className="text-[11px] text-[var(--ink-muted)] m-0 mt-0.5 flex items-center gap-1 truncate">
                                                <MapPin size={11} />
                                                <span className="truncate">{ev.location}</span>
                                            </p>
                                        )}
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => onToggleRsvp(ev)}
                                        className={`btn-press shrink-0 px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer ${
                                            ev.going
                                                ? "bg-[var(--accent-soft)] text-[var(--accent-ink)]"
                                                : "border border-[var(--border-subtle)] text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)]"
                                        }`}
                                    >
                                        {ev.going ? "Going" : "RSVP"}
                                    </button>
                                </div>
                            ))}
                        </div>
                    )}
                </section>

                {/* Friend Requests or Suggested Classmates */}
                <section className="jis-card rounded-2xl p-4">
                    <div className="flex items-center justify-between mb-3">
                        <h3 className="font-display text-[14px] font-semibold text-[var(--ink-primary)] m-0">
                            {friendRequests.length > 0 ? "Friend Requests" : "Classmates"}
                        </h3>
                        <button
                            type="button"
                            onClick={onOpenFriends}
                            className="text-[12px] font-medium text-[var(--accent-ink)] hover:underline cursor-pointer"
                        >
                            See all
                        </button>
                    </div>

                    {friendRequests.length > 0 ? (
                        <div className="space-y-3">
                            {friendRequests.slice(0, 3).map(req => (
                                <div key={req.id} className="flex items-center gap-2.5">
                                    <button type="button" onClick={() => onOpenProfile(req.id)} className="shrink-0 cursor-pointer">
                                        <Avatar src={req.profile_picture} name={req.full_name} size="sm" />
                                    </button>
                                    <div className="flex-1 min-w-0">
                                        <button
                                            type="button"
                                            onClick={() => onOpenProfile(req.id)}
                                            className="text-left text-[13px] font-semibold text-[var(--ink-primary)] truncate block max-w-full hover:underline cursor-pointer"
                                        >
                                            {req.full_name}
                                        </button>
                                        <p className="text-[11px] text-[var(--ink-muted)] m-0 truncate">
                                            {req.department || req.course || "JIS Student"}
                                        </p>
                                    </div>
                                    <div className="flex items-center gap-1 shrink-0">
                                        <button
                                            type="button"
                                            onClick={() => onAcceptRequest(req.id)}
                                            aria-label={`Accept ${req.full_name}`}
                                            className="btn-press w-8 h-8 rounded-lg bg-[var(--accent-primary)] text-white inline-flex items-center justify-center cursor-pointer"
                                        >
                                            <Check size={14} strokeWidth={2.2} />
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => onDeclineRequest(req.id)}
                                            aria-label={`Decline ${req.full_name}`}
                                            className="btn-press w-8 h-8 rounded-lg border border-[var(--border-subtle)] text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)] inline-flex items-center justify-center cursor-pointer"
                                        >
                                            <X size={14} />
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : suggestions.length === 0 ? (
                        <p className="text-[12px] text-[var(--ink-muted)] m-0 py-2">No new classmate suggestions right now.</p>
                    ) : (
                        <div className="space-y-3">
                            {suggestions.slice(0, 4).map(person => (
                                <div key={person.id} className="flex items-center gap-2.5">
                                    <button type="button" onClick={() => onOpenProfile(person.id)} className="shrink-0 cursor-pointer">
                                        <Avatar src={person.profile_picture} name={person.full_name} size="sm" />
                                    </button>
                                    <div className="flex-1 min-w-0">
                                        <button
                                            type="button"
                                            onClick={() => onOpenProfile(person.id)}
                                            className="text-left text-[13px] font-semibold text-[var(--ink-primary)] truncate block max-w-full hover:underline cursor-pointer"
                                        >
                                            {person.full_name}
                                        </button>
                                        <p className="text-[11px] text-[var(--ink-muted)] m-0 truncate">
                                            {person.mutual_count > 0
                                                ? `${person.mutual_count} mutual`
                                                : (person.department || person.course || "JIS University")}
                                        </p>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => onAddFriend(person.id)}
                                        className="btn-press shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[var(--accent-soft)] text-[var(--accent-ink)] text-[11px] font-semibold cursor-pointer"
                                    >
                                        <UserPlus size={12} />
                                        Add
                                    </button>
                                </div>
                            ))}
                        </div>
                    )}
                </section>

                {/* Active Clubs */}
                <section className="jis-card rounded-2xl p-4">
                    <div className="flex items-center justify-between mb-3">
                        <h3 className="font-display text-[14px] font-semibold text-[var(--ink-primary)] m-0">
                            Active Clubs
                        </h3>
                        <button
                            type="button"
                            onClick={onOpenClubs}
                            className="text-[12px] font-medium text-[var(--accent-ink)] hover:underline cursor-pointer"
                        >
                            Explore
                        </button>
                    </div>
                    {approvedClubs.length === 0 ? (
                        <div className="py-2 text-center">
                            <Sparkles size={16} className="mx-auto mb-1 text-[var(--ink-muted)]" />
                            <p className="text-[12px] text-[var(--ink-muted)] m-0">No approved clubs yet.</p>
                        </div>
                    ) : (
                        <div className="space-y-2.5">
                            {approvedClubs.map(club => (
                                <button
                                    key={club.id}
                                    type="button"
                                    onClick={() => onOpenClubDetail(club.id)}
                                    className="w-full flex items-center justify-between gap-2.5 p-2 -mx-2 rounded-xl hover:bg-[var(--bg-subtle)] text-left transition-colors cursor-pointer"
                                >
                                    <div className="flex items-center gap-2.5 min-w-0">
                                        <span
                                            className="w-8 h-8 rounded-xl flex items-center justify-center text-white text-xs font-bold shrink-0"
                                            style={{ backgroundColor: club.accent_color || "#5849E8" }}
                                        >
                                            {club.name.slice(0, 2).toUpperCase()}
                                        </span>
                                        <div className="min-w-0">
                                            <p className="text-[13px] font-semibold text-[var(--ink-primary)] m-0 truncate">
                                                {club.name}
                                            </p>
                                            <p className="text-[11px] text-[var(--ink-muted)] m-0 tabular-nums">
                                                {club.member_count} {club.member_count === 1 ? "member" : "members"}
                                            </p>
                                        </div>
                                    </div>
                                    <span className="text-[11px] font-medium text-[var(--ink-secondary)] shrink-0">
                                        {club.joined ? "Joined" : club.my_membership_status === "pending" ? "Pending" : "View"}
                                    </span>
                                </button>
                            ))}
                        </div>
                    )}
                </section>
            </div>
        </aside>
    );
}
