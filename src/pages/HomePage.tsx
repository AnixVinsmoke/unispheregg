import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ArrowRight, ArrowUpRight, MapPin } from "@phosphor-icons/react";
import { Monitor, Moon, Sun } from "lucide-react";
import { api, formatEventDateParts, parseEventLocalDate } from "../lib/api";
import { useSession } from "../lib/useSession";
import { useTheme } from "../lib/useTheme";
import type { CampusEvent, Club } from "../lib/types";
import { BrandMark, ToastProvider } from "../components/ui";
import { CampusChronicle } from "../components/CampusChronicle";
import { FindCampusMap } from "../components/FindCampusMap";
import { UniversityReviews } from "../components/UniversityReviews";

function HomeContent() {
    const { status, user } = useSession();
    const { mode, resolved, cycleMode } = useTheme();
    const ThemeIcon = mode === "system" ? Monitor : resolved === "dark" ? Moon : Sun;
    const [events, setEvents] = useState<CampusEvent[]>([]);
    const [clubs, setClubs] = useState<Club[]>([]);
    const heroRef = useRef<HTMLElement | null>(null);

    // Only load authorized events/clubs when authenticated; never fetch dashboard posts or chat here
    useEffect(() => {
        if (status !== "authenticated" || !user) {
            setEvents([]);
            setClubs([]);
            return;
        }
        const controller = new AbortController();
        (async () => {
            const [evRes, clubRes] = await Promise.all([
                api<{ events: CampusEvent[] }>("/api/events", { signal: controller.signal }).catch(() => null),
                api<{ clubs: Club[] }>("/api/clubs", { signal: controller.signal }).catch(() => null)
            ]);
            if (controller.signal.aborted) return;
            if (evRes?.ok && evRes.data.success) setEvents(evRes.data.events);
            if (clubRes?.ok && clubRes.data.success) setClubs(clubRes.data.clubs);
        })();
        return () => controller.abort();
    }, [status, user?.id]);

    // Short, crisp hero sequence via GSAP matchMedia (honors prefers-reduced-motion)
    useEffect(() => {
        const el = heroRef.current;
        if (!el) return;
        const mm = gsap.matchMedia();
        mm.add("(prefers-reduced-motion: no-preference)", () => {
            const tl = gsap.timeline({ defaults: { ease: "power3.out" } });
            tl.from(el.querySelectorAll("[data-hero-text]"), {
                y: 12,
                opacity: 0.85,
                duration: 0.36,
                stagger: 0.05,
                clearProps: "transform,opacity"
            }).from(
                el.querySelector("[data-hero-photo]"),
                {
                    scale: 1.025,
                    duration: 0.48,
                    clearProps: "transform"
                },
                "<"
            );
        });
        return () => mm.revert();
    }, []);

    const now = new Date();
    const upcomingEvents = events
        .filter(ev => {
            const dt = parseEventLocalDate(ev.event_date, ev.event_time);
            return !dt || dt >= now;
        })
        .slice(0, 4);

    return (
        <div className="min-h-dvh bg-canvas text-ink">
            <a
                href="#mainContent"
                className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-4 focus:z-[200] focus:px-4 focus:py-2 focus:rounded-xl focus:bg-cobalt focus:text-surface focus:text-sm focus:font-semibold"
            >
                Skip to main content
            </a>

            {/* CLEAN MASTHEAD */}
            <header className="sticky top-0 z-50 h-[64px] bg-surface/95 backdrop-blur-md border-b border-rule">
                <div className="max-w-[1320px] h-full mx-auto px-5 sm:px-6 flex items-center justify-between gap-4">
                    <BrandMark href="/" subtitle="Agarpara · Kolkata" compact={false} />

                    <nav className="hidden lg:flex items-center gap-7 text-sm font-medium text-ink-2" aria-label="Primary navigation">
                        <a href="#campus-events" className="no-underline hover:text-ink transition-colors">Events</a>
                        <a href="#campus-clubs" className="no-underline hover:text-ink transition-colors">Clubs</a>
                        <a href="#campus" className="no-underline hover:text-ink transition-colors">Chronicle</a>
                        <a href="#location" className="no-underline hover:text-ink transition-colors">Location</a>
                        <a href="#reviews" className="no-underline hover:text-ink transition-colors">Reviews</a>
                    </nav>

                    {/* Stable session-aware header actions (no guest flash while loading) */}
                    <div className="flex items-center gap-2 min-w-[124px] justify-end">
                        <button
                            type="button"
                            onClick={cycleMode}
                            title={`Theme: ${mode}`}
                            aria-label={`Switch theme (current: ${mode})`}
                            className="btn-press w-9 h-9 rounded-xl border border-rule bg-surface text-ink-2 hover:text-ink hover:bg-field inline-flex items-center justify-center cursor-pointer"
                        >
                            <ThemeIcon size={16} />
                        </button>
                        {status === "loading" ? (
                            <span className="w-28 h-9 rounded-xl bg-field animate-pulse" aria-hidden="true" />
                        ) : user ? (
                            <>
                                {user.isAdmin && (
                                    <a
                                        href="/admin/admin.html"
                                        className="btn-press inline-flex items-center min-h-[38px] px-3.5 rounded-xl border border-rule bg-field text-xs font-semibold text-ink no-underline hover:bg-paper-warm"
                                    >
                                        Admin
                                    </a>
                                )}
                                <a
                                    href="/campus.html"
                                    className="btn-press inline-flex items-center gap-1.5 min-h-[38px] px-4 rounded-xl bg-cobalt text-sm font-semibold text-white no-underline hover:bg-cobalt-hover"
                                >
                                    <span>Open Campus</span>
                                    <ArrowRight size={15} />
                                </a>
                            </>
                        ) : (
                            <>
                                <a
                                    href="/auth/login.html"
                                    className="btn-press hidden sm:inline-flex items-center min-h-[38px] px-3.5 rounded-xl text-sm font-semibold text-ink-2 no-underline hover:bg-field hover:text-ink"
                                >
                                    Sign in
                                </a>
                                <a
                                    href="/auth/signup.html"
                                    className="btn-press inline-flex items-center min-h-[38px] px-4 rounded-xl bg-cobalt text-sm font-semibold text-white no-underline hover:bg-cobalt-hover"
                                >
                                    Join Campus
                                </a>
                            </>
                        )}
                    </div>
                </div>
            </header>

            <main id="mainContent">
                {/* STUDENT PUBLICATION COVER HERO */}
                <section ref={heroRef} className="relative border-b border-rule pt-10 pb-14 lg:pt-14 lg:pb-20 bg-surface jis-dot-bg">
                    <div className="max-w-[1320px] mx-auto px-5 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
                        <div className="lg:col-span-6 order-2 lg:order-1 flex flex-col gap-5">
                            <div data-hero-text className="inline-flex items-center gap-2 self-start px-3 py-1 rounded-full border border-rule bg-surface shadow-xs">
                                <span className="w-2 h-2 rounded-full bg-[#C8F558] ring-2 ring-[#C8F558]/40" />
                                <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.06em] text-ink-2">
                                    JIS University · Agarpara
                                </span>
                            </div>

                            <h1
                                data-hero-text
                                className="font-display text-[2.75rem] sm:text-[3.85rem] lg:text-[4.65rem] font-bold leading-[0.96] tracking-[-0.04em] text-ink m-0"
                            >
                                Life at Agarpara,{" "}
                                <em className="not-italic text-transparent bg-clip-text bg-gradient-to-r from-[#5B4BFF] via-[#EC4899] to-[#FF5C35]">
                                    in student hands.
                                </em>
                            </h1>

                            <p
                                data-hero-text
                                className="text-base sm:text-[1.08rem] text-ink-2 leading-[1.6] max-w-[44ch] m-0"
                            >
                                The independent student community for JIS University, 81 Nilgunj Road — for campus stories, study notes, event RSVPs, clubs, student marketplace exchanges, and direct messages.
                            </p>

                            <div data-hero-text className="flex flex-wrap items-center gap-3 pt-1">
                                {status === "authenticated" && user ? (
                                    <a
                                        href="/campus.html"
                                        className="btn-press inline-flex items-center gap-2 min-h-[46px] px-5 rounded-xl bg-cobalt text-sm font-semibold text-white no-underline hover:bg-cobalt-hover"
                                    >
                                        <span>Open JIS Campus</span>
                                        <ArrowRight size={16} />
                                    </a>
                                ) : (
                                    <a
                                        href="/auth/signup.html"
                                        className="btn-press inline-flex items-center gap-2 min-h-[46px] px-5 rounded-xl bg-cobalt text-sm font-semibold text-white no-underline hover:bg-cobalt-hover"
                                    >
                                        <span>Join with Student ID</span>
                                        <ArrowRight size={16} />
                                    </a>
                                )}
                                <a
                                    href="#location"
                                    className="btn-press inline-flex items-center gap-2 min-h-[46px] px-5 rounded-xl border border-rule-strong bg-surface text-sm font-semibold text-ink no-underline hover:bg-field"
                                >
                                    <MapPin size={16} className="text-terracotta" />
                                    <span>Find Agarpara Campus</span>
                                </a>
                            </div>
                        </div>

                        <figure className="lg:col-span-6 order-1 lg:order-2 m-0 relative rounded-2xl overflow-hidden border border-rule shadow-card bg-field aspect-[16/10] sm:aspect-[16/11] lg:aspect-[5/4.7]">
                            <picture>
                                <source media="(max-width: 720px)" srcSet="/assets/campus-1-720.jpg" />
                                <img
                                    data-hero-photo
                                    src="/assets/campus-1-1400.jpg"
                                    alt="Students walking across the courtyard toward the twelve-story JIS University Agarpara main building"
                                    width={1400}
                                    height={1756}
                                    fetchPriority="high"
                                    className="w-full h-full object-cover object-[center_42%] block"
                                />
                            </picture>
                            <figcaption className="absolute left-3.5 right-3.5 bottom-3.5 bg-surface/94 backdrop-blur-md border border-rule rounded-xl px-4 py-2.5 flex items-center justify-between gap-2 text-xs text-ink-2">
                                <span className="truncate">
                                    <strong className="text-ink font-semibold">JIS University, Agarpara</strong> · 81 Nilgunj Road
                                </span>
                                <span className="hidden sm:inline font-mono text-[11px] text-ink-muted shrink-0">
                                    Kolkata 700109
                                </span>
                            </figcaption>
                        </figure>
                    </div>
                </section>

                {/* CAMPUS LIFE, EVENTS & CLUBS (AUTHORIZED PREVIEW OR PUBLIC SUMMARY) */}
                <section id="about" className="border-b border-rule py-16 lg:py-24 bg-canvas">
                    <div className="max-w-[1320px] mx-auto px-5 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
                        <div className="lg:col-span-4">
                            <h2 className="font-serif text-3xl sm:text-4xl font-normal tracking-[-0.025em] leading-[1.08] text-ink m-0">
                                Built for everyday life at 81 Nilgunj Road.
                            </h2>
                            <p className="text-ink-2 text-[0.98rem] mt-4 mb-0 leading-relaxed">
                                Instead of scattered chat groups and paper notices, JIS Campus keeps discussions, study files, club rosters, event RSVPs, and lost-and-found contacts inside one verified student network.
                            </p>
                            <p className="text-sm text-ink-muted mt-3 mb-0 leading-relaxed">
                                Every account is confirmed by email and approved by a campus administrator before member posts or messages become visible.
                            </p>
                        </div>

                        <div className="lg:col-span-8 flex flex-col gap-8">
                            {/* EVENTS */}
                            <div id="campus-events" className="bg-surface rounded-2xl border border-rule shadow-card p-6">
                                <div className="flex items-baseline justify-between gap-4 pb-3.5 border-b border-rule">
                                    <h3 className="font-serif text-2xl font-normal m-0 text-ink">On the campus calendar</h3>
                                    {user ? (
                                        <a
                                            href="/campus.html#events"
                                            className="inline-flex items-center gap-1 text-xs font-semibold text-cobalt no-underline hover:underline"
                                        >
                                            All events <ArrowUpRight size={14} />
                                        </a>
                                    ) : (
                                        <a
                                            href="/auth/login.html?next=%2Fcampus.html%23events"
                                            className="inline-flex items-center gap-1 text-xs font-semibold text-cobalt no-underline hover:underline"
                                        >
                                            Sign in to RSVP <ArrowUpRight size={14} />
                                        </a>
                                    )}
                                </div>

                                {user ? (
                                    upcomingEvents.length > 0 ? (
                                        <div>
                                            {upcomingEvents.map(ev => {
                                                const p = formatEventDateParts(ev.event_date);
                                                return (
                                                    <div key={ev.id} className="grid grid-cols-[60px_1fr_auto] gap-4 items-center py-4 border-b border-rule/70 last:border-b-0">
                                                        <div className="rounded-xl bg-field border border-rule py-2 text-center font-mono">
                                                            <strong className="block text-lg font-semibold text-terracotta leading-none tabular-nums">{p.day}</strong>
                                                            <span className="text-[10px] uppercase text-ink-muted">{p.month}</span>
                                                        </div>
                                                        <div className="min-w-0">
                                                            <h4 className="font-sans text-base font-semibold m-0 text-ink truncate">{ev.title}</h4>
                                                            <p className="text-xs text-ink-2 mt-1 mb-0 truncate">
                                                                {ev.location || "JIS University, Agarpara"} · {ev.rsvp_count} going
                                                            </p>
                                                        </div>
                                                        <a
                                                            href="/campus.html#events"
                                                            className="btn-press inline-flex items-center min-h-[36px] px-3.5 rounded-xl border border-rule-strong bg-surface text-xs font-semibold text-ink no-underline hover:bg-field"
                                                        >
                                                            {ev.going ? "Going" : "View"}
                                                        </a>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    ) : (
                                        <p className="text-sm text-ink-2 pt-4 m-0">No upcoming events scheduled yet.</p>
                                    )
                                ) : (
                                    <div className="pt-4 flex flex-wrap items-center justify-between gap-4">
                                        <p className="text-sm text-ink-2 m-0 max-w-lg leading-relaxed">
                                            Seminars, technical expos, and society workshops are visible to approved students with one-tap RSVPs.
                                        </p>
                                        <a
                                            href="/auth/login.html?next=%2Fcampus.html%23events"
                                            className="btn-press inline-flex items-center min-h-[38px] px-4 rounded-xl border border-rule-strong bg-field text-xs font-semibold text-ink no-underline hover:bg-paper-warm"
                                        >
                                            View events
                                        </a>
                                    </div>
                                )}
                            </div>

                            {/* STUDENT CLUBS & UTILITIES */}
                            <div id="campus-clubs" className="bg-surface rounded-2xl border border-rule shadow-card p-6">
                                <div className="flex items-baseline justify-between gap-4 pb-3.5 border-b border-rule">
                                    <h3 className="font-serif text-2xl font-normal m-0 text-ink">Student clubs &amp; campus boards</h3>
                                    {user ? (
                                        <a
                                            href="/campus.html#clubs"
                                            className="inline-flex items-center gap-1 text-xs font-semibold text-cobalt no-underline hover:underline"
                                        >
                                            Open directory <ArrowUpRight size={14} />
                                        </a>
                                    ) : (
                                        <a
                                            href="/auth/login.html?next=%2Fcampus.html%23clubs"
                                            className="inline-flex items-center gap-1 text-xs font-semibold text-cobalt no-underline hover:underline"
                                        >
                                            Browse clubs <ArrowUpRight size={14} />
                                        </a>
                                    )}
                                </div>

                                {user && clubs.length > 0 ? (
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-4">
                                        {clubs.slice(0, 4).map(club => (
                                            <a
                                                key={club.id}
                                                href="/campus.html#clubs"
                                                className="block text-left bg-field/80 border border-rule rounded-xl p-4 no-underline hover:bg-field hover:border-rule-strong transition-colors"
                                            >
                                                <div className="flex items-center justify-between gap-2">
                                                    <strong className="font-sans text-sm font-semibold text-ink">{club.name}</strong>
                                                    <span className="font-mono text-xs text-ink-muted tabular-nums">{club.member_count}</span>
                                                </div>
                                                <p className="text-xs text-ink-2 mt-1 mb-0 line-clamp-2">
                                                    {club.description || "Student society at JIS University, Agarpara."}
                                                </p>
                                            </a>
                                        ))}
                                    </div>
                                ) : (
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4">
                                        <div className="rounded-xl bg-field/80 border border-rule p-4">
                                            <h4 className="font-sans text-base font-semibold m-0 text-ink">Clubs &amp; Study Files</h4>
                                            <p className="text-sm text-ink-2 mt-1.5 mb-0 leading-relaxed">
                                                Join engineering, design, pharmacy, and media societies or share course notes and study documents.
                                            </p>
                                        </div>
                                        <div className="rounded-xl bg-field/80 border border-rule p-4">
                                            <h4 className="font-sans text-base font-semibold m-0 text-ink">Marketplace &amp; Lost &amp; Found</h4>
                                            <p className="text-sm text-ink-2 mt-1.5 mb-0 leading-relaxed">
                                                Pass on textbooks and lab gear between semesters or report misplaced items with campus-only messaging.
                                            </p>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </section>

                {/* CAMPUS CHRONICLE */}
                <CampusChronicle />

                {/* FIND JIS UNIVERSITY (GOOGLE MAPS) */}
                <FindCampusMap />

                {/* UNIVERSITY REVIEWS DIRECTLY BENEATH THE MAP */}
                <UniversityReviews user={user} />

                {/* COMPACT PUBLIC #community ANCHOR (NO EMBEDDED DASHBOARD!) */}
                <section id="community" className="bg-canvas py-14 lg:py-16">
                    <div className="max-w-[1320px] mx-auto px-5 sm:px-6">
                        <div className="bg-surface rounded-2xl border border-rule shadow-card p-7 lg:p-9 flex flex-wrap items-center justify-between gap-6">
                            <div className="max-w-xl">
                                <h2 className="font-serif text-3xl sm:text-4xl font-normal tracking-[-0.025em] m-0 text-ink">
                                    {user ? `Welcome back, ${(user.fullName || "Student").split(" ")[0]}.` : "Step inside JIS Campus."}
                                </h2>
                                <p className="text-sm sm:text-base text-ink-2 mt-2 mb-0">
                                    {user
                                        ? "Your feed, stories, messages, clubs, and saved posts are waiting on the campus page."
                                        : "Register with your Student ID and verify your email. Once approved, your student dashboard opens at /campus.html."}
                                </p>
                            </div>
                            <div className="flex flex-wrap gap-3">
                                {user ? (
                                    <a
                                        href="/campus.html"
                                        className="btn-press inline-flex items-center gap-2 min-h-[44px] px-5 rounded-xl bg-cobalt text-sm font-semibold text-surface no-underline hover:bg-cobalt-hover"
                                    >
                                        <span>Open Campus</span>
                                        <ArrowRight size={16} />
                                    </a>
                                ) : (
                                    <>
                                        <a
                                            href="/auth/login.html"
                                            className="btn-press inline-flex items-center min-h-[44px] px-5 rounded-xl bg-cobalt text-sm font-semibold text-surface no-underline hover:bg-cobalt-hover"
                                        >
                                            Sign in
                                        </a>
                                        <a
                                            href="/auth/signup.html"
                                            className="btn-press inline-flex items-center min-h-[44px] px-5 rounded-xl border border-rule-strong bg-field text-sm font-semibold text-ink no-underline hover:bg-paper-warm"
                                        >
                                            Create account
                                        </a>
                                    </>
                                )}
                            </div>
                        </div>
                    </div>
                </section>
            </main>

            <footer className="bg-surface border-t border-rule py-10">
                <div className="max-w-[1320px] mx-auto px-5 sm:px-6 flex flex-wrap items-center justify-between gap-6">
                    <div>
                        <span className="font-sans text-lg font-extrabold tracking-[-0.02em] text-ink">JIS Campus</span>
                        <p className="text-xs text-ink-muted mt-1 mb-0 max-w-md">
                            Independent student community for JIS University, 81 Nilgunj Road, Agarpara, Kolkata 700109. Not an official university portal.
                        </p>
                    </div>
                    <nav className="flex flex-wrap gap-5 text-sm text-ink-2" aria-label="Footer navigation">
                        <a href="#campus" className="no-underline hover:text-ink">Chronicle</a>
                        <a href="#location" className="no-underline hover:text-ink">Location</a>
                        <a href="#reviews" className="no-underline hover:text-ink">Reviews</a>
                        <a href="/campus.html" className="no-underline hover:text-ink">Campus</a>
                        <a href="/auth/login.html" className="no-underline hover:text-ink">Sign in</a>
                    </nav>
                </div>
            </footer>
        </div>
    );
}

export function HomePage() {
    return (
        <ToastProvider>
            <HomeContent />
        </ToastProvider>
    );
}
