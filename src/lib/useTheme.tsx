import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

export type ThemeMode = "light" | "dark" | "system";
export type ResolvedTheme = "light" | "dark";

const STORAGE_KEY = "jis_campus_theme";

interface ThemeContextValue {
    mode: ThemeMode;
    resolved: ResolvedTheme;
    setMode: (mode: ThemeMode) => void;
    cycleMode: () => void;
}

const ThemeContext = createContext<ThemeContextValue>({
    mode: "system",
    resolved: "light",
    setMode: () => {},
    cycleMode: () => {}
});

function readStoredMode(): ThemeMode {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw === "light" || raw === "dark" || raw === "system") return raw;
    } catch {
        // ignore storage errors
    }
    return "system";
}

function getSystemPreference(): ResolvedTheme {
    if (typeof window === "undefined" || !window.matchMedia) return "light";
    return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function applyThemeClass(resolved: ResolvedTheme) {
    if (typeof document === "undefined") return;
    document.documentElement.classList.toggle("dark", resolved === "dark");
    document.documentElement.style.colorScheme = resolved;
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
    const [mode, setModeState] = useState<ThemeMode>(readStoredMode);
    const [systemPref, setSystemPref] = useState<ResolvedTheme>(getSystemPreference);

    const resolved: ResolvedTheme = mode === "system" ? systemPref : mode;

    useEffect(() => {
        applyThemeClass(resolved);
    }, [resolved]);

    useEffect(() => {
        if (typeof window === "undefined" || !window.matchMedia) return;
        const mq = window.matchMedia("(prefers-color-scheme: dark)");
        const onChange = () => setSystemPref(mq.matches ? "dark" : "light");
        mq.addEventListener("change", onChange);
        return () => mq.removeEventListener("change", onChange);
    }, []);

    const setMode = useCallback((next: ThemeMode) => {
        setModeState(next);
        try {
            localStorage.setItem(STORAGE_KEY, next);
        } catch {
            // ignore
        }
    }, []);

    const cycleMode = useCallback(() => {
        setMode(mode === "light" ? "dark" : mode === "dark" ? "system" : "light");
    }, [mode, setMode]);

    const value = useMemo(
        () => ({ mode, resolved, setMode, cycleMode }),
        [mode, resolved, setMode, cycleMode]
    );

    return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
    return useContext(ThemeContext);
}
