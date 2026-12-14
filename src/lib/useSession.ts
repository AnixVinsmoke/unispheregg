import { useCallback, useEffect, useState } from "react";
import { api } from "./api";
import type { User } from "./types";

export type SessionStatus = "loading" | "guest" | "authenticated";

export function useSession() {
    const [status, setStatus] = useState<SessionStatus>("loading");
    const [user, setUser] = useState<User | null>(null);

    const refresh = useCallback(async (signal?: AbortSignal) => {
        try {
            const res = await api<{ user: User }>("/api/me", { signal });
            if (signal?.aborted) return;
            if (res.ok && res.data.success && res.data.user) {
                setUser(res.data.user);
                setStatus("authenticated");
                if (res.data.user.preferences?.reducedMotion) {
                    document.documentElement.dataset.reducedMotion = "true";
                } else {
                    delete document.documentElement.dataset.reducedMotion;
                }
            } else {
                setUser(null);
                setStatus("guest");
            }
        } catch {
            if (signal?.aborted) return;
            setUser(null);
            setStatus("guest");
        }
    }, []);

    useEffect(() => {
        const controller = new AbortController();
        refresh(controller.signal);

        const onStorage = (e: StorageEvent) => {
            if (e.key === "jis_campus_auth_sync") {
                refresh();
            }
        };
        window.addEventListener("storage", onStorage);
        return () => {
            controller.abort();
            window.removeEventListener("storage", onStorage);
        };
    }, [refresh]);

    const updateUser = useCallback((next: User | null | ((prev: User | null) => User | null)) => {
        setUser(prev => {
            const resolved = typeof next === "function" ? next(prev) : next;
            setStatus(resolved ? "authenticated" : "guest");
            if (resolved?.preferences?.reducedMotion) {
                document.documentElement.dataset.reducedMotion = "true";
            } else {
                delete document.documentElement.dataset.reducedMotion;
            }
            return resolved;
        });
    }, []);

    return { status, user, setUser: updateUser, refresh };
}
