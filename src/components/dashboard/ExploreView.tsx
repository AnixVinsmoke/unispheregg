import React from "react";
import { Calendar, MapPin, Sparkles, UserPlus, Users } from "lucide-react";
import { CampusEvent, Club, PersonSummary } from "../../lib/types";
import type { DashboardView } from "./LeftSidebar";
import { Avatar } from "../ui";

export function ExploreView({
    events,
    clubs,
    suggestions,
    onNavigate,
    onOpenClubDetail,
    onOpenProfile,
    onAddFriend,
    onToggleRsvp
}: {
    events: CampusEvent[];
    clubs: Club[];
    suggestions: PersonSummary[];
    onNavigate: (tab: DashboardView) => void;
    onOpenClubDetail: (clubId: number) => void;
    onOpenProfile: (userId: number) => void;
    onAddFriend: (userId: number) => void;
    onToggleRsvp: (ev: CampusEvent) => void;
}) {
    const approvedClubs = clubs.filter(c => c.status !== "pending" && c.status !== "rejected");

    return (
        <div className="space-y-6">
            <div className="jis-card rounded-2xl p-6">
                <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-[-0.025em] text-[var(--ink-primary)] m-0">
                    Explore JIS Campus
                </h1>
                <p className="text-sm text-[var(--ink-secondary)] mt-1.5 mb-0">
                    Discover student-led communities, upcoming events at Agarpara, and classmates across departments.
                </p>
            </div>

            {/* Approved Clubs */}
            <section className="space-y-3">
                <div className="flex items-center justify-between">
                    <h2 className="font-display text-lg font-semibold text-[var(--ink-primary)] m-0">
                        Campus Clubs & Communities
                    </h2>
                    <button
                        type="button"
                        onClick={() => onNavigate("clubs")}
                        className="text-xs font-semibold text-[var(--accent-ink)] hover:underline cursor-pointer"
                    >
                        All clubs →
                    </button>
                </div>
                {approvedClubs.length === 0 ? (
                    <div className="jis-card rounded-2xl p-6 text-center">
                        <Sparkles size={20} className="mx-auto mb-2 text-[var(--ink-muted)]" />
                        <p className="text-sm text-[var(--ink-secondary)] m-0">No approved clubs yet. Propose one from the Clubs tab.</p>
                    </div>
                ) : (
                    <div className="grid sm:grid-cols-2 gap-3">
                        {approvedClubs.slice(0, 4).map(club => (
                            <button
                                key={club.id}
                                type="button"
                                onClick={() => onOpenClubDetail(club.id)}
                                className="jis-card rounded-2xl p-4 text-left hover:border-[var(--border-strong)] transition-colors cursor-pointer"
                            >
                                <div className="flex items-center gap-3 mb-2">
                                    <span
                                        className="w-10 h-10 rounded-xl flex items-center justify-center text-white text-sm font-bold shrink-0"
                                        style={{ backgroundColor: club.accent_color || "#5849E8" }}
                                    >
                                        {club.name.slice(0, 2).toUpperCase()}
                                    </span>
                                    <div className="min-w-0">
                                        <p className="text-sm font-semibold text-[var(--ink-primary)] m-0 truncate">{club.name}</p>
                                        <p className="text-xs text-[var(--ink-muted)] m-0">
                                            {club.category || "General"} · {club.member_count} {club.member_count === 1 ? "member" : "members"}
                                        </p>
                                    </div>
                                </div>
                                {club.description && (
                                    <p className="text-xs text-[var(--ink-secondary)] line-clamp-2 m-0">{club.description}</p>
                                )}
                            </button>
                        ))}
                    </div>
                )}
            </section>

            {/* Upcoming Events */}
            <section className="space-y-3">
                <div className="flex items-center justify-between">
                    <h2 className="font-display text-lg font-semibold text-[var(--ink-primary)] m-0">
                        Upcoming Events
                    </h2>
                    <button
                        type="button"
                        onClick={() => onNavigate("events")}
                        className="text-xs font-semibold text-[var(--accent-ink)] hover:underline cursor-pointer"
                    >
                        View schedule →
                    </button>
                </div>
                {events.length === 0 ? (
                    <div className="jis-card rounded-2xl p-6 text-center">
                        <Calendar size={20} className="mx-auto mb-2 text-[var(--ink-muted)]" />
                        <p className="text-sm text-[var(--ink-secondary)] m-0">No upcoming events right now.</p>
                    </div>
                ) : (
                    <div className="grid sm:grid-cols-2 gap-3">
                        {events.slice(0, 4).map(ev => (
                            <div key={ev.id} className="jis-card rounded-2xl p-4 flex flex-col justify-between gap-3">
                                <div>
                                    <p className="text-sm font-semibold text-[var(--ink-primary)] m-0">{ev.title}</p>
                                    <p className="text-xs text-[var(--ink-muted)] mt-1 mb-0 flex items-center gap-1.5">
                                        <Calendar size={12} />
                                        <span>{ev.event_date}{ev.event_time ? ` · ${ev.event_time}` : ""}</span>
                                    </p>
                                    {ev.location && (
                                        <p className="text-xs text-[var(--ink-muted)] mt-0.5 mb-0 flex items-center gap-1.5">
                                            <MapPin size={12} />
                                            <span>{ev.location}</span>
                                        </p>
                                    )}
                                </div>
                                <div className="flex items-center justify-between pt-2 border-t border-[var(--border-subtle)]">
                                    <span className="text-xs text-[var(--ink-muted)] tabular-nums">{ev.rsvp_count} going</span>
                                    <button
                                        type="button"
                                        onClick={() => onToggleRsvp(ev)}
                                        className={`btn-press px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer ${
                                            ev.going
                                                ? "bg-[var(--accent-soft)] text-[var(--accent-ink)]"
                                                : "bg-[var(--accent-primary)] text-white"
                                        }`}
                                    >
                                        {ev.going ? "Going" : "RSVP"}
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </section>

            {/* Suggested Students */}
            <section className="space-y-3">
                <div className="flex items-center justify-between">
                    <h2 className="font-display text-lg font-semibold text-[var(--ink-primary)] m-0">
                        People on Campus
                    </h2>
                    <button
                        type="button"
                        onClick={() => onNavigate("friends")}
                        className="text-xs font-semibold text-[var(--accent-ink)] hover:underline cursor-pointer"
                    >
                        Directory →
                    </button>
                </div>
                {suggestions.length === 0 ? (
                    <div className="jis-card rounded-2xl p-6 text-center">
                        <Users size={20} className="mx-auto mb-2 text-[var(--ink-muted)]" />
                        <p className="text-sm text-[var(--ink-secondary)] m-0">You are connected with everyone suggested so far.</p>
                    </div>
                ) : (
                    <div className="grid sm:grid-cols-2 gap-3">
                        {suggestions.slice(0, 6).map(person => (
                            <div key={person.id} className="jis-card rounded-2xl p-4 flex items-center justify-between gap-3">
                                <button
                                    type="button"
                                    onClick={() => onOpenProfile(person.id)}
                                    className="flex items-center gap-3 min-w-0 text-left cursor-pointer"
                                >
                                    <Avatar src={person.profile_picture} name={person.full_name} size="md" />
                                    <div className="min-w-0">
                                        <p className="text-sm font-semibold text-[var(--ink-primary)] m-0 truncate">{person.full_name}</p>
                                        <p className="text-xs text-[var(--ink-muted)] m-0 truncate">
                                            {[person.department, person.course].filter(Boolean).join(" · ") || "JIS University"}
                                        </p>
                                    </div>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => onAddFriend(person.id)}
                                    className="btn-press shrink-0 inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[var(--accent-soft)] text-[var(--accent-ink)] text-xs font-semibold cursor-pointer"
                                >
                                    <UserPlus size={14} />
                                    Connect
                                </button>
                            </div>
                        ))}
                    </div>
                )}
            </section>
        </div>
    );
}
