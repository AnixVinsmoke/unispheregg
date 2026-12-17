import React, { useEffect, useMemo, useRef, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import {
    Bookmark,
    Calendar,
    Compass,
    FileText,
    Home,
    MessageCircle,
    Moon,
    Search,
    ShoppingBag,
    Sparkles,
    Sun,
    UserCheck,
    Users,
    X
} from "lucide-react";
import { apiJson } from "../../lib/api";
import { useTheme } from "../../lib/useTheme";
import { GlobalSearchResult } from "../../lib/types";
import type { DashboardView } from "./LeftSidebar";
import { Avatar } from "../ui";

const RECENT_KEY = "jis_campus_recent_searches";

interface CommandItem {
    id: string;
    label: string;
    hint?: string;
    group: string;
    icon: React.ReactNode;
    onSelect: () => void;
}

export function CommandPalette({
    open,
    onOpenChange,
    onNavigate,
    onOpenProfile,
    onOpenMessages
}: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onNavigate: (tab: DashboardView) => void;
    onOpenProfile: (userId: number) => void;
    onOpenMessages: () => void;
}) {
    const { resolved, setMode } = useTheme();
    const [query, setQuery] = useState("");
    const [results, setResults] = useState<GlobalSearchResult | null>(null);
    const [loading, setLoading] = useState(false);
    const [activeIdx, setActiveIdx] = useState(0);
    const [recent, setRecent] = useState<string[]>(() => {
        try {
            const raw = localStorage.getItem(RECENT_KEY);
            return raw ? JSON.parse(raw) : [];
        } catch {
            return [];
        }
    });
    const inputRef = useRef<HTMLInputElement | null>(null);

    useEffect(() => {
        if (!open) {
            setQuery("");
            setResults(null);
            setActiveIdx(0);
            return;
        }
        const t = window.setTimeout(() => inputRef.current?.focus(), 40);
        return () => window.clearTimeout(t);
    }, [open]);

    useEffect(() => {
        const q = query.trim();
        if (q.length < 2) {
            setResults(null);
            setLoading(false);
            return;
        }
        setLoading(true);
        const timer = window.setTimeout(async () => {
            try {
                const data = await apiJson<GlobalSearchResult>(`/api/search?q=${encodeURIComponent(q)}`);
                setResults(data);
                setActiveIdx(0);
            } catch {
                setResults(null);
            } finally {
                setLoading(false);
            }
        }, 180);
        return () => window.clearTimeout(timer);
    }, [query]);

    const saveRecent = (term: string) => {
        const clean = term.trim();
        if (clean.length < 2) return;
        const next = [clean, ...recent.filter(r => r !== clean)].slice(0, 5);
        setRecent(next);
        try {
            localStorage.setItem(RECENT_KEY, JSON.stringify(next));
        } catch {
            // ignore
        }
    };

    const items: CommandItem[] = useMemo(() => {
        const q = query.trim();
        const close = () => onOpenChange(false);

        if (q.length >= 2 && results) {
            const list: CommandItem[] = [];
            results.people.forEach(p => {
                list.push({
                    id: `person-${p.id}`,
                    group: "People",
                    label: p.full_name || "JIS Student",
                    hint: [p.department, p.course].filter(Boolean).join(" · ") || "Student",
                    icon: <Avatar src={p.profile_picture} name={p.full_name} size="xs" />,
                    onSelect: () => {
                        saveRecent(q);
                        onOpenProfile(p.id);
                        close();
                    }
                });
            });
            results.clubs.forEach(c => {
                list.push({
                    id: `club-${c.id}`,
                    group: "Clubs",
                    label: c.name,
                    hint: c.description || "Campus club",
                    icon: <Sparkles size={16} strokeWidth={1.75} className="text-[var(--accent-primary)]" />,
                    onSelect: () => {
                        saveRecent(q);
                        onNavigate("clubs");
                        close();
                    }
                });
            });
            results.events.forEach(ev => {
                list.push({
                    id: `event-${ev.id}`,
                    group: "Events",
                    label: ev.title,
                    hint: [ev.event_date, ev.location].filter(Boolean).join(" · "),
                    icon: <Calendar size={16} strokeWidth={1.75} className="text-[var(--accent-primary)]" />,
                    onSelect: () => {
                        saveRecent(q);
                        onNavigate("events");
                        close();
                    }
                });
            });
            results.posts.forEach(post => {
                list.push({
                    id: `post-${post.id}`,
                    group: "Posts",
                    label: post.content.slice(0, 80),
                    hint: post.full_name || "Campus post",
                    icon: <FileText size={16} strokeWidth={1.75} className="text-[var(--ink-secondary)]" />,
                    onSelect: () => {
                        saveRecent(q);
                        onNavigate("feed");
                        close();
                    }
                });
            });
            results.listings.forEach(l => {
                list.push({
                    id: `listing-${l.id}`,
                    group: "Marketplace",
                    label: l.title,
                    hint: l.is_free ? "Free" : `₹${l.price_inr}`,
                    icon: <ShoppingBag size={16} strokeWidth={1.75} className="text-[var(--ink-secondary)]" />,
                    onSelect: () => {
                        saveRecent(q);
                        onNavigate("marketplace");
                        close();
                    }
                });
            });
            return list;
        }

        const quick: CommandItem[] = [
            {
                id: "nav-feed",
                group: "Navigate",
                label: "Campus Feed",
                hint: "Home stream & announcements",
                icon: <Home size={16} strokeWidth={1.75} />,
                onSelect: () => { onNavigate("feed"); close(); }
            },
            {
                id: "nav-explore",
                group: "Navigate",
                label: "Explore Campus",
                hint: "Discover people, clubs & events",
                icon: <Compass size={16} strokeWidth={1.75} />,
                onSelect: () => { onNavigate("explore"); close(); }
            },
            {
                id: "nav-clubs",
                group: "Navigate",
                label: "Clubs & Communities",
                hint: "Sub-groups, showcase & proposals",
                icon: <Sparkles size={16} strokeWidth={1.75} />,
                onSelect: () => { onNavigate("clubs"); close(); }
            },
            {
                id: "nav-friends",
                group: "Navigate",
                label: "Friends & Directory",
                hint: "Requests & classmates",
                icon: <UserCheck size={16} strokeWidth={1.75} />,
                onSelect: () => { onNavigate("friends"); close(); }
            },
            {
                id: "nav-messages",
                group: "Navigate",
                label: "Open Messages",
                hint: "Direct chats & study groups",
                icon: <MessageCircle size={16} strokeWidth={1.75} />,
                onSelect: () => { onOpenMessages(); close(); }
            },
            {
                id: "nav-events",
                group: "Navigate",
                label: "Upcoming Events",
                hint: "Fests, hackathons & workshops",
                icon: <Calendar size={16} strokeWidth={1.75} />,
                onSelect: () => { onNavigate("events"); close(); }
            },
            {
                id: "nav-marketplace",
                group: "Navigate",
                label: "Campus Marketplace",
                hint: "Books, electronics & gear",
                icon: <ShoppingBag size={16} strokeWidth={1.75} />,
                onSelect: () => { onNavigate("marketplace"); close(); }
            },
            {
                id: "nav-saved",
                group: "Navigate",
                label: "Saved Posts",
                hint: "Bookmarked campus updates",
                icon: <Bookmark size={16} strokeWidth={1.75} />,
                onSelect: () => { onNavigate("saved"); close(); }
            },
            {
                id: "action-theme",
                group: "Preferences",
                label: resolved === "dark" ? "Switch to Light Mode" : "Switch to Dark Mode",
                hint: "Appearance",
                icon: resolved === "dark" ? <Sun size={16} strokeWidth={1.75} /> : <Moon size={16} strokeWidth={1.75} />,
                onSelect: () => {
                    setMode(resolved === "dark" ? "light" : "dark");
                    close();
                }
            }
        ];

        if (!q) return quick;
        const lower = q.toLowerCase();
        return quick.filter(item => item.label.toLowerCase().includes(lower) || (item.hint || "").toLowerCase().includes(lower));
    }, [query, results, resolved, onNavigate, onOpenMessages, onOpenProfile, onOpenChange, setMode]);

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === "ArrowDown") {
            e.preventDefault();
            setActiveIdx(i => (items.length ? (i + 1) % items.length : 0));
        } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setActiveIdx(i => (items.length ? (i - 1 + items.length) % items.length : 0));
        } else if (e.key === "Enter" && items[activeIdx]) {
            e.preventDefault();
            items[activeIdx].onSelect();
        }
    };

    const grouped = useMemo(() => {
        const map = new Map<string, Array<CommandItem & { flatIdx: number }>>();
        items.forEach((item, idx) => {
            const arr = map.get(item.group) || [];
            arr.push({ ...item, flatIdx: idx });
            map.set(item.group, arr);
        });
        return Array.from(map.entries());
    }, [items]);

    return (
        <Dialog.Root open={open} onOpenChange={onOpenChange}>
            <Dialog.Portal>
                <Dialog.Overlay className="fixed inset-0 z-[120] bg-black/50 backdrop-blur-[2px] flex items-start justify-center pt-[10vh] px-4" />
                <Dialog.Content
                    onKeyDown={handleKeyDown}
                    aria-label="Global campus search and command palette"
                    className="fixed top-[10vh] left-1/2 -translate-x-1/2 z-[121] w-[min(600px,calc(100vw-24px))] rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--ink-primary)] shadow-[var(--shadow-float)] overflow-hidden"
                >
                    <Dialog.Title className="sr-only">Search JIS Campus</Dialog.Title>
                    <Dialog.Description className="sr-only">
                        Search students, posts, clubs, events, or jump to any section.
                    </Dialog.Description>
                    <div className="flex items-center gap-3 px-4 h-13 border-b border-[var(--border-subtle)]">
                        <Search size={18} strokeWidth={1.75} className="text-[var(--ink-muted)] shrink-0" />
                        <input
                            ref={inputRef}
                            type="text"
                            value={query}
                            onChange={e => setQuery(e.target.value)}
                            placeholder="Search students, clubs, events, posts or jump to..."
                            className="flex-1 bg-transparent text-[15px] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:outline-none"
                        />
                        {query && (
                            <button
                                type="button"
                                onClick={() => setQuery("")}
                                aria-label="Clear search"
                                className="p-1.5 rounded-lg text-[var(--ink-muted)] hover:text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
                            >
                                <X size={15} />
                            </button>
                        )}
                        <kbd className="hidden sm:inline-flex items-center px-1.5 py-0.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[11px] font-mono text-[var(--ink-muted)]">
                            ESC
                        </kbd>
                    </div>

                    {recent.length > 0 && query.trim().length < 2 && (
                        <div className="flex items-center gap-1.5 px-4 py-2 border-b border-[var(--border-subtle)] bg-[var(--bg-subtle)]/50 overflow-x-auto no-scrollbar">
                            <span className="text-[11px] font-medium text-[var(--ink-muted)] shrink-0 mr-1">Recent:</span>
                            {recent.map(term => (
                                <button
                                    key={term}
                                    type="button"
                                    onClick={() => setQuery(term)}
                                    className="px-2.5 py-1 rounded-full bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] cursor-pointer shrink-0"
                                >
                                    {term}
                                </button>
                            ))}
                        </div>
                    )}

                    <div className="max-h-[58dvh] overflow-y-auto p-2">
                        {loading && (
                            <div className="py-8 text-center text-sm text-[var(--ink-muted)]">Searching JIS Campus…</div>
                        )}
                        {!loading && items.length === 0 && (
                            <div className="py-10 text-center">
                                <Users size={22} className="mx-auto mb-2 text-[var(--ink-muted)]" />
                                <p className="text-sm font-medium text-[var(--ink-primary)] m-0">No matches found</p>
                                <p className="text-xs text-[var(--ink-muted)] mt-1 mb-0">Try another keyword or clear the search.</p>
                            </div>
                        )}
                        {!loading && grouped.map(([group, groupItems]) => (
                            <div key={group} className="mb-2 last:mb-0">
                                <div className="px-2.5 py-1.5 text-[11px] font-semibold text-[var(--ink-muted)] uppercase tracking-wider">
                                    {group}
                                </div>
                                <div className="space-y-0.5">
                                    {groupItems.map(item => {
                                        const active = item.flatIdx === activeIdx;
                                        return (
                                            <button
                                                key={item.id}
                                                type="button"
                                                onMouseEnter={() => setActiveIdx(item.flatIdx)}
                                                onClick={item.onSelect}
                                                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left transition-colors cursor-pointer ${
                                                    active
                                                        ? "bg-[var(--accent-soft)] text-[var(--accent-ink)]"
                                                        : "text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)]"
                                                }`}
                                            >
                                                <span className="shrink-0 flex items-center justify-center w-6 h-6">
                                                    {item.icon}
                                                </span>
                                                <span className="flex-1 min-w-0">
                                                    <span className="block text-sm font-medium truncate">{item.label}</span>
                                                    {item.hint && (
                                                        <span className="block text-xs text-[var(--ink-muted)] truncate">{item.hint}</span>
                                                    )}
                                                </span>
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>
                        ))}
                    </div>

                    <div className="hidden sm:flex items-center justify-between px-4 py-2 border-t border-[var(--border-subtle)] bg-[var(--bg-subtle)]/40 text-[11px] text-[var(--ink-muted)]">
                        <span>Use ↑↓ to navigate · Enter to open</span>
                        <span>JIS Campus Search</span>
                    </div>
                </Dialog.Content>
            </Dialog.Portal>
        </Dialog.Root>
    );
}
