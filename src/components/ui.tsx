import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { Minus, Plus, X } from "lucide-react";
import { getAvatarTone, getInitial } from "../lib/api";

/* =====================================================
   TOAST CONTEXT
===================================================== */

interface ToastItem {
    id: number;
    message: string;
    tone: "info" | "success" | "error";
}

const ToastContext = createContext<{
    toast: (message: string, tone?: "info" | "success" | "error") => void;
}>({ toast: () => {} });

export function useToast() {
    return useContext(ToastContext);
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
    const [items, setItems] = useState<ToastItem[]>([]);

    const toast = useCallback((message: string, tone: "info" | "success" | "error" = "info") => {
        const id = Date.now() + Math.random();
        setItems(prev => [...prev.slice(-2), { id, message, tone }]);
        window.setTimeout(() => {
            setItems(prev => prev.filter(item => item.id !== id));
        }, 3400);
    }, []);

    return (
        <ToastContext.Provider value={{ toast }}>
            {children}
            <div
                className="fixed right-4 lg:right-6 bottom-[calc(80px+env(safe-area-inset-bottom,0px))] lg:bottom-20 z-[140] flex flex-col gap-2 max-w-[min(380px,calc(100vw-32px))] pointer-events-none"
                role="status"
                aria-live="polite"
            >
                {items.map(item => (
                    <div
                        key={item.id}
                        className={`pointer-events-auto rounded-xl border px-4 py-3 text-sm font-medium shadow-[var(--shadow-float)] bg-[var(--bg-surface)] text-[var(--ink-primary)] ${
                            item.tone === "error"
                                ? "border-red-500/40 bg-red-500/10 text-red-600 dark:text-red-400"
                                : item.tone === "success"
                                    ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                                    : "border-[var(--border-strong)]"
                        }`}
                    >
                        {item.message}
                    </div>
                ))}
            </div>
        </ToastContext.Provider>
    );
}

/* =====================================================
   CUSTOM JIS CAMPUS EMBLEM & WORDMARK
===================================================== */

export function BrandMark({
    href = "/",
    subtitle = "",
    compact = true,
    hideTextOnMobile = false
}: {
    href?: string;
    subtitle?: string;
    compact?: boolean;
    hideTextOnMobile?: boolean;
}) {
    return (
        <a href={href} className="inline-flex items-center gap-2.5 no-underline text-ink group shrink-0">
            <span
                aria-hidden="true"
                className="relative w-8 h-8 rounded-[10px] bg-cobalt text-white inline-flex items-center justify-center font-display font-extrabold text-[13px] tracking-[-0.04em] shadow-xs group-hover:bg-cobalt-hover group-hover:-rotate-3 transition-all"
            >
                JC
                <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-[#C8F558] ring-2 ring-[var(--bg-surface)]" />
            </span>
            <span className={`${hideTextOnMobile ? "hidden sm:inline" : ""} font-display text-[1.1rem] font-bold tracking-[-0.03em] leading-none text-ink whitespace-nowrap`}>
                JIS Campus
            </span>
            {!compact && subtitle && (
                <span className="hidden sm:inline font-mono text-[11px] uppercase tracking-[0.06em] text-ink-muted border-l border-rule pl-2.5 whitespace-nowrap">
                    {subtitle}
                </span>
            )}
        </a>
    );
}

/* =====================================================
   AVATAR (EXPRESSIVE COLOR SWATCH + GENUINE PRESENCE DOT)
===================================================== */

export function Avatar({
    name,
    src,
    size = "md",
    online = false,
    className = ""
}: {
    name?: string | null;
    src?: string | null;
    size?: "xs" | "sm" | "md" | "lg" | "xl";
    online?: boolean;
    className?: string;
}) {
    const dims =
        size === "xs"
            ? "w-7 h-7 text-[11px]"
            : size === "sm"
                ? "w-8 h-8 text-xs"
                : size === "lg"
                    ? "w-14 h-14 text-lg"
                    : size === "xl"
                        ? "w-[76px] h-[76px] text-2xl"
                        : "w-10 h-10 text-sm";

    const dotSize =
        size === "xs" || size === "sm"
            ? "w-2.5 h-2.5"
            : size === "xl" || size === "lg"
                ? "w-3.5 h-3.5"
                : "w-3 h-3";

    const tone = getAvatarTone(name);

    return (
        <span className={`relative inline-flex shrink-0 ${className}`}>
            <span
                className={`${dims} rounded-full ${src ? "bg-field" : tone} font-bold inline-flex items-center justify-center overflow-hidden border border-black/5`}
            >
                {src ? (
                    <img src={src} alt={name || "Student"} className="w-full h-full object-cover" loading="lazy" />
                ) : (
                    <span aria-hidden="true">{getInitial(name)}</span>
                )}
            </span>
            {online && (
                <span
                    aria-label="Active now"
                    className={`absolute bottom-0 right-0 ${dotSize} rounded-full bg-mint ring-2 ring-surface`}
                />
            )}
        </span>
    );
}

export function Badge({
    children,
    tone = "neutral"
}: {
    children: React.ReactNode;
    tone?: "neutral" | "cobalt" | "terracotta" | "ochre" | "forest" | "crimson" | "indigo" | "amber";
}) {
    const styles: Record<string, string> = {
        neutral: "bg-field text-ink-2 border-rule",
        cobalt: "bg-cobalt-soft text-cobalt border-cobalt/20",
        indigo: "bg-cobalt-soft text-cobalt border-cobalt/20",
        terracotta: "bg-terracotta-soft text-terracotta-text border-terracotta/25",
        ochre: "bg-ochre-soft text-ochre border-ochre/25",
        amber: "bg-ochre-soft text-ochre border-ochre/25",
        forest: "bg-forest-soft text-forest border-forest/25",
        crimson: "bg-crimson-soft text-crimson border-crimson/25"
    };
    return (
        <span
            className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold border ${styles[tone]}`}
        >
            {children}
        </span>
    );
}

/* =====================================================
   ACCESSIBLE RADIX MODAL & CONFIRM DIALOG
===================================================== */

export function ModalDialog({
    open,
    onOpenChange,
    title,
    description,
    maxWidth = "max-w-[540px]",
    children
}: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    title: string;
    description?: string;
    maxWidth?: string;
    children: React.ReactNode;
}) {
    return (
        <Dialog.Root open={open} onOpenChange={onOpenChange}>
            <Dialog.Portal>
                    <Dialog.Overlay className="dialog-overlay fixed inset-0 z-[100] bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4">
                    <Dialog.Content
                        className={`dialog-content relative w-full ${maxWidth} max-h-[88dvh] overflow-y-auto rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--ink-primary)] p-6 shadow-[var(--shadow-float)]`}
                    >
                        <div className="flex items-start justify-between gap-4 mb-4">
                            <div className="min-w-0">
                                <Dialog.Title className="font-display text-xl font-semibold tracking-[-0.02em] text-[var(--ink-primary)] m-0">
                                    {title}
                                </Dialog.Title>
                                {description && (
                                    <Dialog.Description className="text-sm text-[var(--ink-secondary)] mt-1 mb-0">
                                        {description}
                                    </Dialog.Description>
                                )}
                            </div>
                            <Dialog.Close asChild>
                                <button
                                    type="button"
                                    aria-label="Close dialog"
                                    className="btn-press inline-flex items-center justify-center w-9 h-9 rounded-xl text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)] cursor-pointer shrink-0"
                                >
                                    <X size={18} strokeWidth={1.75} />
                                </button>
                            </Dialog.Close>
                        </div>
                        {children}
                    </Dialog.Content>
                </Dialog.Overlay>
            </Dialog.Portal>
        </Dialog.Root>
    );
}

export function ConfirmDialog({
    open,
    onOpenChange,
    title,
    message,
    confirmLabel = "Confirm",
    danger = false,
    onConfirm
}: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    title: string;
    message: string;
    confirmLabel?: string;
    danger?: boolean;
    onConfirm: () => void;
}) {
    return (
        <ModalDialog open={open} onOpenChange={onOpenChange} title={title} description={message} maxWidth="max-w-[440px]">
            <div className="flex justify-end gap-2.5 pt-2">
                <button
                    type="button"
                    onClick={() => onOpenChange(false)}
                    className="btn-press min-h-[40px] px-4 rounded-xl border border-rule-strong bg-surface text-sm font-semibold text-ink hover:bg-field cursor-pointer"
                >
                    Cancel
                </button>
                <button
                    type="button"
                    onClick={() => {
                        onOpenChange(false);
                        onConfirm();
                    }}
                    className={`btn-press min-h-[40px] px-4 rounded-xl text-sm font-semibold cursor-pointer ${
                        danger
                            ? "bg-crimson text-surface hover:bg-crimson/90"
                            : "bg-cobalt text-surface hover:bg-cobalt-hover"
                    }`}
                >
                    {confirmLabel}
                </button>
            </div>
        </ModalDialog>
    );
}

/* =====================================================
   INTERACTIVE IMAGE CROP / REPOSITION MODAL (AVATAR & COVER)
===================================================== */

export function ImageCropModal({
    open,
    file,
    aspect,
    title,
    onCancel,
    onConfirm
}: {
    open: boolean;
    file: File | null;
    aspect: "square" | "cover";
    title: string;
    onCancel: () => void;
    onConfirm: (croppedFile: File) => void;
}) {
    const [imgUrl, setImgUrl] = useState<string | null>(null);
    const [imgNatural, setImgNatural] = useState<{ w: number; h: number } | null>(null);
    const [zoom, setZoom] = useState(1);
    const [offset, setOffset] = useState({ x: 0, y: 0 });
    const dragRef = useRef<{ startX: number; startY: number; origX: number; origY: number } | null>(null);
    const imgRef = useRef<HTMLImageElement | null>(null);

    useEffect(() => {
        if (!file || !open) {
            setImgUrl(null);
            setImgNatural(null);
            setZoom(1);
            setOffset({ x: 0, y: 0 });
            return;
        }
        const url = URL.createObjectURL(file);
        setImgUrl(url);
        setZoom(1);
        setOffset({ x: 0, y: 0 });
        return () => URL.revokeObjectURL(url);
    }, [file, open]);

    const boxW = aspect === "square" ? 280 : 420;
    const boxH = aspect === "square" ? 280 : 150;

    const handleApply = () => {
        const img = imgRef.current;
        if (!img || !imgNatural || !file) return;

        const outW = aspect === "square" ? 512 : 1200;
        const outH = aspect === "square" ? 512 : 428;
        const canvas = document.createElement("canvas");
        canvas.width = outW;
        canvas.height = outH;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
            onConfirm(file);
            return;
        }

        const baseScale = Math.max(boxW / imgNatural.w, boxH / imgNatural.h);
        const drawScale = baseScale * zoom;
        const ratioX = outW / boxW;
        const ratioY = outH / boxH;

        ctx.fillStyle = "#F4F6FB";
        ctx.fillRect(0, 0, outW, outH);

        const drawnW = imgNatural.w * drawScale * ratioX;
        const drawnH = imgNatural.h * drawScale * ratioY;
        const cx = (outW - drawnW) / 2 + offset.x * ratioX;
        const cy = (outH - drawnH) / 2 + offset.y * ratioY;
        ctx.drawImage(img, cx, cy, drawnW, drawnH);

        canvas.toBlob(
            blob => {
                if (!blob) {
                    onConfirm(file);
                    return;
                }
                const outFile = new File([blob], aspect === "square" ? "avatar.jpg" : "cover.jpg", {
                    type: "image/jpeg"
                });
                onConfirm(outFile);
            },
            "image/jpeg",
            0.9
        );
    };

    const baseScale = imgNatural ? Math.max(boxW / imgNatural.w, boxH / imgNatural.h) : 1;

    return (
        <ModalDialog
            open={open && Boolean(file)}
            onOpenChange={o => { if (!o) onCancel(); }}
            title={title}
            description="Drag to reposition and adjust zoom before saving."
            maxWidth="max-w-[500px]"
        >
            <div className="flex flex-col items-center gap-4">
                <div
                    style={{ width: boxW, height: boxH }}
                    className={`relative overflow-hidden bg-field border border-rule-strong select-none touch-none cursor-grab active:cursor-grabbing ${
                        aspect === "square" ? "rounded-full" : "rounded-2xl"
                    }`}
                    onPointerDown={e => {
                        (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
                        dragRef.current = { startX: e.clientX, startY: e.clientY, origX: offset.x, origY: offset.y };
                    }}
                    onPointerMove={e => {
                        if (!dragRef.current) return;
                        const dx = e.clientX - dragRef.current.startX;
                        const dy = e.clientY - dragRef.current.startY;
                        setOffset({
                            x: Math.max(-180, Math.min(180, dragRef.current.origX + dx)),
                            y: Math.max(-180, Math.min(180, dragRef.current.origY + dy))
                        });
                    }}
                    onPointerUp={() => { dragRef.current = null; }}
                    onPointerCancel={() => { dragRef.current = null; }}
                >
                    {imgUrl && (
                        <img
                            ref={imgRef}
                            src={imgUrl}
                            alt="Crop preview"
                            draggable={false}
                            onLoad={e => {
                                const el = e.currentTarget;
                                setImgNatural({ w: el.naturalWidth, h: el.naturalHeight });
                            }}
                            style={{
                                width: imgNatural ? imgNatural.w * baseScale : boxW,
                                height: imgNatural ? imgNatural.h * baseScale : boxH,
                                transform: `translate(calc(-50% + ${offset.x}px), calc(-50% + ${offset.y}px)) scale(${zoom})`,
                                left: "50%",
                                top: "50%",
                                position: "absolute",
                                maxWidth: "none"
                            }}
                        />
                    )}
                </div>

                <div className="flex items-center gap-3 w-full max-w-[320px]">
                    <Minus size={16} className="text-[var(--ink-muted)] shrink-0" />
                    <input
                        type="range"
                        aria-label="Zoom image"
                        min={1}
                        max={2.4}
                        step={0.05}
                        value={zoom}
                        onChange={e => setZoom(Number(e.target.value))}
                        className="flex-1 accent-[var(--accent-primary)]"
                    />
                    <Plus size={16} className="text-[var(--ink-muted)] shrink-0" />
                </div>

                <div className="flex justify-end gap-2.5 w-full pt-2 border-t border-[var(--border-subtle)]">
                    <button
                        type="button"
                        onClick={onCancel}
                        className="btn-press min-h-[40px] px-4 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] text-sm font-semibold text-[var(--ink-primary)] cursor-pointer"
                    >
                        Cancel
                    </button>
                    <button
                        type="button"
                        onClick={handleApply}
                        className="btn-press min-h-[40px] px-5 rounded-xl bg-[var(--accent-primary)] text-sm font-semibold text-white hover:bg-[var(--accent-hover)] cursor-pointer"
                    >
                        Save photo
                    </button>
                </div>
            </div>
        </ModalDialog>
    );
}
