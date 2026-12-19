import type { ProfileCompletion, User } from "./types";

export interface ApiResult<T = Record<string, unknown>> {
    ok: boolean;
    status: number;
    data: T & { success?: boolean; message?: string; code?: string };
}

export async function api<T = Record<string, unknown>>(
    url: string,
    options: Omit<RequestInit, "body"> & { body?: unknown } = {}
): Promise<ApiResult<T>> {
    const { body, headers, ...rest } = options;
    const init: RequestInit = {
        credentials: "same-origin",
        ...rest,
        headers: { ...(headers as Record<string, string> | undefined) }
    };

    if (body !== undefined) {
        if (body instanceof FormData) {
            const fileBytes = Array.from(body.values()).reduce((size, value) => size + (value instanceof Blob ? value.size : 0), 0);
            if (fileBytes > 4 * 1024 * 1024 && import.meta.env.VITE_HOSTED_UPLOAD_LIMIT) {
                return {
                    ok: false,
                    status: 413,
                    data: { success: false, message: "Uploads on the hosted site must be 4 MiB or smaller in total." } as ApiResult<T>["data"]
                };
            }
            init.body = body;
        } else if (typeof body === "object") {
            (init.headers as Record<string, string>)["Content-Type"] = "application/json";
            init.body = JSON.stringify(body);
        } else {
            init.body = String(body);
        }
    }

    let res: Response;
    try {
        res = await fetch(url, init);
    } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") throw error;
        return {
            ok: false,
            status: 0,
            data: { success: false, message: "Could not connect. Please check your connection and try again." } as ApiResult<T>["data"]
        };
    }
    let data: unknown;
    try {
        data = await res.json();
    } catch {
        data = { success: false, message: res.status === 413 ? "The upload is too large. Try a file under 4 MiB." : `Request failed (${res.status})` };
    }
    return {
        ok: res.ok,
        status: res.status,
        data: data as T & { success?: boolean; message?: string; code?: string }
    };
}

export async function apiJson<T = Record<string, unknown>>(
    url: string,
    options: Omit<RequestInit, "body"> & { body?: unknown } = {}
): Promise<T & { success?: boolean; message?: string; code?: string }> {
    const res = await api<T>(url, options);
    if (!res.ok || res.data?.success === false) {
        throw new Error(res.data?.message || `Request failed (${res.status})`);
    }
    return res.data;
}

export function prefersReducedMotion(): boolean {
    if (typeof window === "undefined") return false;
    if (document.documentElement.dataset.reducedMotion === "true") return true;
    return Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches);
}

export function computeCompletion(u: User): ProfileCompletion {
    if (u.completion) return u.completion;
    const checks: Array<{ key: ProfileCompletion["missingFields"][number]; done: boolean }> = [
        { key: "fullName", done: Boolean(u.fullName?.trim()) },
        { key: "academic", done: Boolean(u.department?.trim() && u.course?.trim() && u.semester?.trim() && u.section?.trim()) },
        { key: "bio", done: Boolean(u.bio?.trim()) },
        { key: "interests", done: Boolean(u.interests?.trim()) },
        { key: "profilePicture", done: Boolean(u.profilePicture?.trim()) },
        { key: "coverPhoto", done: Boolean(u.coverPhoto?.trim()) }
    ];
    const done = checks.filter(c => c.done).length;
    return {
        percent: Math.round((done / checks.length) * 100),
        missingFields: checks.filter(c => !c.done).map(c => c.key)
    };
}

export const MISSING_FIELD_LABELS: Record<ProfileCompletion["missingFields"][number], string> = {
    fullName: "full name",
    academic: "academic details",
    bio: "short bio",
    interests: "campus interests",
    profilePicture: "profile photo",
    coverPhoto: "cover banner"
};

export function parseUtcDate(value?: string | null | number): Date | null {
    if (value === undefined || value === null || value === "") return null;
    if (typeof value === "number") {
        const d = new Date(value);
        return Number.isNaN(d.getTime()) ? null : d;
    }
    const raw = String(value).trim();
    const normalized = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(raw)
        ? raw.replace(" ", "T") + "Z"
        : raw;
    const date = new Date(normalized);
    return Number.isNaN(date.getTime()) ? null : date;
}

export function formatRelativeTime(value?: string | null | number): string {
    const date = parseUtcDate(value);
    if (!date) return "";
    const diffSec = Math.floor((Date.now() - date.getTime()) / 1000);
    if (diffSec < 45) return "Just now";
    const diffMin = Math.floor(diffSec / 60);
    if (diffMin < 60) return `${diffMin}m ago`;
    const diffHr = Math.floor(diffMin / 60);
    if (diffHr < 24) return `${diffHr}h ago`;
    const diffDay = Math.floor(diffHr / 24);
    if (diffDay < 7) return `${diffDay}d ago`;
    return date.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

export function formatChatTime(value?: string | null | number): string {
    const date = parseUtcDate(value);
    if (!date) return "";
    const now = new Date();
    const sameDay =
        date.getFullYear() === now.getFullYear() &&
        date.getMonth() === now.getMonth() &&
        date.getDate() === now.getDate();
    if (sameDay) {
        return date.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });
    }
    return date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

export function formatShortDate(value?: string | null): string {
    const date = parseUtcDate(value);
    if (!date) return "";
    return date.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

export function formatFileSize(bytes?: number): string {
    if (!bytes || bytes <= 0) return "—";
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function parseEventLocalDate(dateStr?: string | null, timeStr?: string | null): Date | null {
    if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return null;
    const [y, m, d] = dateStr.split("-").map(Number);
    let hh = 23;
    let mm = 59;
    if (timeStr && /^\d{2}:\d{2}/.test(timeStr)) {
        const parts = timeStr.split(":").map(Number);
        hh = parts[0];
        mm = parts[1];
    }
    return new Date(y, m - 1, d, hh, mm, 0);
}

export function formatEventDateParts(dateStr?: string | null) {
    if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
        return { day: "--", month: "TBD", year: "", full: dateStr || "Date TBD" };
    }
    const [y, m, d] = dateStr.split("-").map(Number);
    const dt = new Date(y, m - 1, d);
    return {
        day: String(d).padStart(2, "0"),
        month: dt.toLocaleDateString(undefined, { month: "short" }).toUpperCase(),
        year: String(y),
        full: dt.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric", year: "numeric" })
    };
}

export function formatTime12(timeStr?: string | null): string {
    if (!timeStr) return "";
    const match = timeStr.match(/^(\d{1,2}):(\d{2})/);
    if (!match) return timeStr;
    let h = Number(match[1]);
    const m = match[2];
    const ampm = h >= 12 ? "PM" : "AM";
    h = h % 12 || 12;
    return `${h}:${m} ${ampm}`;
}

export function getInitial(name?: string | null): string {
    const clean = String(name || "J").trim();
    return clean ? clean.charAt(0).toUpperCase() : "J";
}

export function getTwoLetterInitials(name?: string | null): string {
    const parts = String(name || "JC")
        .trim()
        .split(/\s+/)
        .filter(w => /^[A-Za-z0-9]/.test(w));
    if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    return (parts[0] || "JC").slice(0, 2).toUpperCase();
}

const AVATAR_TONES = [
    "bg-[#4338CA] text-white",
    "bg-[#EA580C] text-white",
    "bg-[#059669] text-white",
    "bg-[#E11D48] text-white",
    "bg-[#0284C7] text-white",
    "bg-[#D97706] text-white"
];

export function getAvatarTone(seed?: string | null): string {
    const str = String(seed || "JIS");
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
        hash = (hash * 31 + str.charCodeAt(i)) | 0;
    }
    return AVATAR_TONES[Math.abs(hash) % AVATAR_TONES.length];
}

export function safeNextUrl(raw: string | null): string | null {
    if (!raw) return null;
    try {
        const decoded = decodeURIComponent(raw);
        if (decoded.startsWith("/") && !decoded.startsWith("//") && !decoded.includes("\\")) {
            return decoded;
        }
    } catch {
        // ignore invalid URI
    }
    return null;
}

export const JIS_CAMPUS_LOCATION = {
    name: "JIS University",
    street: "81, Nilgunj Road, Agarpara",
    cityLine: "Kolkata 700109, West Bengal, India",
    fullAddress: "JIS University, 81 Nilgunj Road, Agarpara, Kolkata 700109, West Bengal, India",
    embedUrl:
        "https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3681.404631675457!2d88.37576757435653!3d22.675976229175344!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x39f89c46c06efd83%3A0x36a29a26ce825e99!2sJIS%20UNIVERSITY!5e0!3m2!1sen!2sin!4v1764593014529!5m2!1sen!2sin",
    mapsUrl:
        "https://www.google.com/maps/search/?api=1&query=JIS+University+81+Nilgunj+Road+Agarpara+Kolkata+700109",
    directionsUrl:
        "https://www.google.com/maps/dir/?api=1&destination=JIS+University+81+Nilgunj+Road+Agarpara+Kolkata+700109"
};
