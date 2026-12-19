import React, { useEffect, useState } from "react";
import { ArrowLeft, GraduationCap, ShieldCheck } from "@phosphor-icons/react";
import { api, safeNextUrl } from "../lib/api";
import type { User } from "../lib/types";
import { BrandMark, ToastProvider } from "../components/ui";

/* =====================================================
   SHARED EDITORIAL SPLIT AUTH SHELL
===================================================== */

function AuthShell({
    image,
    imageCaption,
    title,
    subtitle,
    step,
    children
}: {
    image: string;
    imageCaption: string;
    title: string;
    subtitle: string;
    step?: 1 | 2 | 3;
    children: React.ReactNode;
}) {
    return (
        <ToastProvider>
            <div className="min-h-dvh grid grid-cols-1 lg:grid-cols-12 bg-paper text-ink">
                <aside className="hidden lg:flex lg:col-span-6 relative flex-col justify-between p-10 bg-paper-warm border-r border-rule overflow-hidden">
                    <img
                        src={image}
                        alt=""
                        aria-hidden="true"
                        className="absolute inset-0 w-full h-full object-cover object-center"
                    />
                    <div
                        aria-hidden="true"
                        className="absolute inset-0 bg-gradient-to-b from-ink/35 via-ink/15 to-ink/85"
                    />
                    <div className="relative z-10">
                        <a
                            href="/index.html"
                            className="inline-flex items-center gap-2 min-h-[40px] px-4 rounded-full bg-paper/92 text-ink text-xs font-semibold no-underline border border-rule backdrop-blur-sm hover:bg-paper"
                        >
                            <ArrowLeft size={15} /> Back to Unisphere
                        </a>
                    </div>
                    <div className="relative z-10 text-surface max-w-md">
                        <p className="font-mono text-xs uppercase tracking-[0.08em] text-paper/80 m-0 mb-2">
                            JIS University · Agarpara, Kolkata
                        </p>
                        <h2 className="font-serif text-4xl font-normal leading-[1.06] tracking-[-0.025em] m-0">
                            {imageCaption}
                        </h2>
                    </div>
                </aside>

                <main className="lg:col-span-6 flex flex-col justify-center px-5 py-10 sm:px-10">
                    <div className="w-full max-w-[430px] mx-auto flex flex-col gap-6">
                        <div className="flex items-center justify-between gap-3">
                            <BrandMark href="/index.html" compact />
                            <a href="/index.html" className="lg:hidden text-xs font-semibold text-ink-2 no-underline hover:text-ink">
                                &larr; Home
                            </a>
                        </div>

                        {step && (
                            <div className="flex items-center gap-2 text-xs font-semibold" aria-label="Registration steps">
                                {(["1. Account", "2. Verify", "3. Profile"] as const).map((label, idx) => {
                                    const num = idx + 1;
                                    const isDone = num < step;
                                    const isAct = num === step;
                                    return (
                                        <span
                                            key={label}
                                            className={`px-2.5 py-1 rounded border ${
                                                isAct
                                                    ? "bg-cobalt-soft border-cobalt/30 text-cobalt"
                                                    : isDone
                                                        ? "bg-forest-soft border-forest/25 text-forest"
                                                        : "bg-paper-warm border-rule text-ink-muted"
                                            }`}
                                        >
                                            {label}
                                        </span>
                                    );
                                })}
                            </div>
                        )}

                        <div>
                            <h1 className="font-serif text-3xl sm:text-4xl font-normal tracking-[-0.025em] leading-[1.1] m-0 text-ink">
                                {title}
                            </h1>
                            <p className="text-sm text-ink-2 mt-2 mb-0">{subtitle}</p>
                        </div>

                        {children}
                    </div>
                </main>
            </div>
        </ToastProvider>
    );
}

function PasswordField({
    id,
    label,
    value,
    onChange,
    autoComplete,
    placeholder,
    rightAction
}: {
    id: string;
    label: string;
    value: string;
    onChange: (v: string) => void;
    autoComplete: string;
    placeholder: string;
    rightAction?: React.ReactNode;
}) {
    const [show, setShow] = useState(false);
    return (
        <div>
            <div className="flex items-center justify-between mb-1.5">
                <label htmlFor={id} className="text-sm font-semibold text-ink">{label}</label>
                {rightAction}
            </div>
            <div className="relative flex items-center">
                <input
                    id={id}
                    type={show ? "text" : "password"}
                    value={value}
                    onChange={e => onChange(e.target.value)}
                    autoComplete={autoComplete}
                    placeholder={placeholder}
                    required
                    className="w-full min-h-[44px] pl-3.5 pr-16 rounded-md border border-rule-strong bg-surface text-base text-ink"
                />
                <button
                    type="button"
                    onClick={() => setShow(s => !s)}
                    aria-label={show ? "Hide password" : "Show password"}
                    className="absolute right-1 min-w-[54px] min-h-[38px] rounded text-xs font-semibold text-ink-2 hover:bg-paper-warm hover:text-ink cursor-pointer"
                >
                    {show ? "Hide" : "Show"}
                </button>
            </div>
        </div>
    );
}

function InlineAlert({ alert }: { alert: { tone: "error" | "warning" | "success"; text: string; actionHref?: string; actionLabel?: string } | null }) {
    if (!alert) return null;
    const cls =
        alert.tone === "success"
            ? "border-forest/30 bg-forest-soft text-forest"
            : alert.tone === "warning"
                ? "border-ochre/35 bg-ochre-soft text-ochre"
                : "border-crimson/35 bg-crimson-soft text-crimson";
    return (
        <div role="alert" className={`rounded-md border px-3.5 py-3 text-sm ${cls}`}>
            <div>{alert.text}</div>
            {alert.actionHref && alert.actionLabel && (
                <a href={alert.actionHref} className="inline-block mt-1.5 font-semibold underline text-current">
                    {alert.actionLabel}
                </a>
            )}
        </div>
    );
}

/* =====================================================
   1. LOGIN PAGE (+ FORGOT / RESET PASSWORD)
===================================================== */

export function LoginPage() {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [rememberMe, setRememberMe] = useState(false);
    const [busy, setBusy] = useState(false);
    const [demoRole, setDemoRole] = useState<"student" | "admin" | null>(null);
    const [alert, setAlert] = useState<{ tone: "error" | "warning" | "success"; text: string; actionHref?: string; actionLabel?: string } | null>(null);

    const [recoveryOpen, setRecoveryOpen] = useState(false);
    const [resetEmail, setResetEmail] = useState("");
    const [resetSent, setResetSent] = useState(false);
    const [resetCode, setResetCode] = useState("");
    const [newPassword, setNewPassword] = useState("");
    const [recoveryAlert, setRecoveryAlert] = useState<{ tone: "error" | "warning" | "success"; text: string } | null>(null);

    const handleDemo = async (role: "student" | "admin") => {
        setAlert(null);
        setDemoRole(role);
        setBusy(true);
        try {
            const res = await api<{ user: User }>("/api/demo-login", {
                method: "POST",
                body: { role }
            });
            if (!res.ok || !res.data.success) {
                setAlert({ tone: "error", text: res.data.message || "Could not open the demo. Please try again." });
                return;
            }
            try {
                localStorage.setItem("jis_campus_auth_sync", String(Date.now()));
            } catch {}
            window.location.href = role === "admin" ? "/admin/admin.html" : "/campus.html";
        } finally {
            setBusy(false);
            setDemoRole(null);
        }
    };

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        setAlert(null);
        if (!email.trim() || !password) {
            setAlert({ tone: "error", text: "Please enter your email and password." });
            return;
        }
        setBusy(true);
        const res = await api<{ user: User; email?: string }>("/api/login", {
            method: "POST",
            body: { email: email.trim(), password, rememberMe }
        });
        setBusy(false);

        if (!res.ok || !res.data.success) {
            if (res.data.code === "EMAIL_UNVERIFIED") {
                sessionStorage.setItem("signupEmail", res.data.email || email.trim());
                setAlert({ tone: "warning", text: res.data.message || "Please verify your email.", actionHref: "/auth/verify.html", actionLabel: "Verify your email now →" });
            } else if (res.data.code === "PROFILE_INCOMPLETE") {
                setAlert({ tone: "warning", text: res.data.message || "Complete your profile.", actionHref: "/auth/profile-setup.html", actionLabel: "Finish profile setup →" });
            } else if (res.data.code === "ACCOUNT_PENDING") {
                setAlert({ tone: "warning", text: res.data.message || "Awaiting administrator approval." });
            } else {
                setAlert({ tone: "error", text: res.data.message || "Sign in failed." });
            }
            return;
        }

        try {
            localStorage.setItem("jis_campus_auth_sync", String(Date.now()));
        } catch {}

        const next = safeNextUrl(new URLSearchParams(window.location.search).get("next"));
        if (next) window.location.href = next;
        else if (res.data.user?.isAdmin) window.location.href = "/admin/admin.html";
        else window.location.href = "/campus.html";
    };

    const handleForgot = async (e: React.FormEvent) => {
        e.preventDefault();
        setRecoveryAlert(null);
        const res = await api("/api/forgot-password", { method: "POST", body: { email: resetEmail.trim() } });
        if (!res.ok || !res.data.success) {
            setRecoveryAlert({ tone: "error", text: res.data.message || "Could not send reset code." });
            return;
        }
        setResetSent(true);
        setRecoveryAlert({ tone: "success", text: res.data.message || "Reset code sent if account exists." });
    };

    const handleReset = async (e: React.FormEvent) => {
        e.preventDefault();
        setRecoveryAlert(null);
        const res = await api("/api/reset-password", {
            method: "POST",
            body: { email: resetEmail.trim(), code: resetCode.trim(), newPassword }
        });
        if (!res.ok || !res.data.success) {
            setRecoveryAlert({ tone: "error", text: res.data.message || "Could not reset password." });
            return;
        }
        setRecoveryOpen(false);
        setEmail(resetEmail.trim());
        setAlert({ tone: "success", text: res.data.message || "Password updated. Sign in below." });
    };

    return (
        <AuthShell
            image="/assets/campus-1-1400.jpg"
            imageCaption="Welcome back to 81 Nilgunj Road."
            title={recoveryOpen ? "Reset password" : "Sign in"}
            subtitle={recoveryOpen ? "We'll send a 6-digit recovery code to your registered email." : "Access the verified Unisphere student network."}
        >
            {!recoveryOpen ? (
                <>
                    <InlineAlert alert={alert} />
                    <form onSubmit={handleLogin} className="flex flex-col gap-4" noValidate>
                        <div>
                            <label htmlFor="email" className="block text-sm font-semibold text-ink mb-1.5">Email address</label>
                            <input
                                id="email"
                                type="email"
                                value={email}
                                onChange={e => setEmail(e.target.value)}
                                autoComplete="email"
                                placeholder="name@example.com"
                                required
                                className="w-full min-h-[44px] px-3.5 rounded-md border border-rule-strong bg-surface text-base text-ink"
                            />
                        </div>

                        <PasswordField
                            id="password"
                            label="Password"
                            value={password}
                            onChange={setPassword}
                            autoComplete="current-password"
                            placeholder="Enter your password"
                            rightAction={
                                <button
                                    type="button"
                                    onClick={() => {
                                        setResetEmail(email.trim());
                                        setRecoveryOpen(true);
                                        setAlert(null);
                                    }}
                                    className="text-xs font-semibold text-cobalt hover:underline bg-transparent border-0 p-0 cursor-pointer"
                                >
                                    Forgot password?
                                </button>
                            }
                        />

                        <label className="flex items-center gap-2.5 text-sm text-ink-2 cursor-pointer">
                            <input
                                type="checkbox"
                                checked={rememberMe}
                                onChange={e => setRememberMe(e.target.checked)}
                                className="w-4 h-4 accent-cobalt"
                            />
                            <span>Keep me signed in on this device for 30 days</span>
                        </label>

                        <button
                            type="submit"
                            disabled={busy}
                            className="btn-press min-h-[46px] rounded-md bg-cobalt text-sm font-semibold text-surface hover:bg-cobalt-hover disabled:opacity-55 cursor-pointer"
                        >
                            {busy && !demoRole ? "Signing in..." : "Sign in"}
                        </button>
                    </form>

                    <div className="pt-4 border-t border-rule">
                        <p className="text-xs font-semibold text-ink-2 mb-2.5">Explore the demo</p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            <button type="button" disabled={busy} onClick={() => void handleDemo("student")}
                                className="btn-press min-h-[48px] px-3 rounded-md border border-rule-strong bg-surface text-sm font-semibold text-ink hover:border-cobalt hover:text-cobalt disabled:opacity-55 cursor-pointer flex items-center justify-center gap-2">
                                <GraduationCap size={20} weight="duotone" aria-hidden="true" />
                                {demoRole === "student" ? "Opening…" : "Demo Student"}
                            </button>
                            <button type="button" disabled={busy} onClick={() => void handleDemo("admin")}
                                className="btn-press min-h-[48px] px-3 rounded-md border border-rule-strong bg-surface text-sm font-semibold text-ink hover:border-cobalt hover:text-cobalt disabled:opacity-55 cursor-pointer flex items-center justify-center gap-2">
                                <ShieldCheck size={20} weight="duotone" aria-hidden="true" />
                                {demoRole === "admin" ? "Opening…" : "Demo Admin"}
                            </button>
                        </div>
                    </div>

                    <div className="pt-4 border-t border-rule text-sm text-ink-2 text-center">
                        New to Unisphere?{" "}
                        <a href="/auth/signup.html" className="font-semibold text-cobalt no-underline hover:underline">
                            Create an account
                        </a>
                    </div>
                </>
            ) : (
                <div className="bg-surface border border-rule rounded-xl p-5 flex flex-col gap-4">
                    <InlineAlert alert={recoveryAlert} />
                    <form onSubmit={handleForgot} className="flex flex-col gap-3">
                        <div>
                            <label htmlFor="resetEmail" className="block text-sm font-semibold text-ink mb-1.5">Registered email</label>
                            <input
                                id="resetEmail"
                                type="email"
                                value={resetEmail}
                                onChange={e => setResetEmail(e.target.value)}
                                required
                                className="w-full min-h-[44px] px-3.5 rounded-md border border-rule-strong bg-surface text-base text-ink"
                            />
                        </div>
                        <button type="submit" className="btn-press min-h-[42px] rounded-md bg-cobalt text-sm font-semibold text-surface cursor-pointer">
                            Send 6-digit reset code
                        </button>
                    </form>

                    {resetSent && (
                        <form onSubmit={handleReset} className="flex flex-col gap-3 pt-3 border-t border-rule">
                            <div>
                                <label htmlFor="resetCode" className="block text-sm font-semibold text-ink mb-1.5">6-digit code</label>
                                <input
                                    id="resetCode"
                                    inputMode="numeric"
                                    maxLength={6}
                                    value={resetCode}
                                    onChange={e => setResetCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                                    className="w-full min-h-[44px] px-3.5 rounded-md border border-rule-strong bg-surface font-mono text-xl text-center tracking-[0.3em]"
                                />
                            </div>
                            <PasswordField
                                id="newPassword"
                                label="New password"
                                value={newPassword}
                                onChange={setNewPassword}
                                autoComplete="new-password"
                                placeholder="At least 8 characters"
                            />
                            <button type="submit" className="btn-press min-h-[42px] rounded-md bg-cobalt text-sm font-semibold text-surface cursor-pointer">
                                Update password
                            </button>
                        </form>
                    )}

                    <button
                        type="button"
                        onClick={() => setRecoveryOpen(false)}
                        className="text-xs font-semibold text-ink-2 hover:text-ink bg-transparent border-0 cursor-pointer self-start"
                    >
                        &larr; Back to sign in
                    </button>
                </div>
            )}
        </AuthShell>
    );
}

/* =====================================================
   2. SIGNUP PAGE
===================================================== */

export function SignupPage() {
    const [email, setEmail] = useState("");
    const [studentId, setStudentId] = useState("");
    const [password, setPassword] = useState("");
    const [confirm, setConfirm] = useState("");
    const [agreed, setAgreed] = useState(false);
    const [busy, setBusy] = useState(false);
    const [alert, setAlert] = useState<{ tone: "error" | "warning" | "success"; text: string; actionHref?: string; actionLabel?: string } | null>(null);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setAlert(null);
        if (!email.trim().includes("@")) return setAlert({ tone: "error", text: "Please enter a valid email address." });
        if (studentId.trim().length < 3) return setAlert({ tone: "error", text: "Please enter a valid Student ID." });
        if (password.length < 8) return setAlert({ tone: "error", text: "Password must be at least 8 characters long." });
        if (password !== confirm) return setAlert({ tone: "error", text: "Passwords do not match." });
        if (!agreed) return setAlert({ tone: "error", text: "Please confirm the student community guidelines." });

        setBusy(true);
        const reg = await api("/api/register", { method: "POST", body: { email: email.trim(), studentId: studentId.trim(), password } });
        if (!reg.ok || !reg.data.success) {
            setBusy(false);
            return setAlert({ tone: "error", text: reg.data.message || "Unable to create account." });
        }
        sessionStorage.setItem("signupEmail", email.trim());
        const otp = await api("/api/send-otp", { method: "POST", body: { email: email.trim() } });
        setBusy(false);
        if (!otp.ok || !otp.data.success) {
            return setAlert({
                tone: "warning",
                text: otp.data.message || "Account saved, but verification email could not be sent.",
                actionHref: "/auth/verify.html",
                actionLabel: "Continue to verification page →"
            });
        }
        window.location.href = "/auth/verify.html";
    };

    return (
        <AuthShell
            image="/assets/campus-2-960.jpg"
            imageCaption="Join the verified student network."
            title="Create account"
            subtitle="Use your email and JIS Student ID to request membership."
            step={1}
        >
            <InlineAlert alert={alert} />
            <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
                <div>
                    <label htmlFor="email" className="block text-sm font-semibold text-ink mb-1.5">Email address</label>
                    <input id="email" type="email" value={email} onChange={e => setEmail(e.target.value)} autoComplete="email" placeholder="you@example.com" required className="w-full min-h-[44px] px-3.5 rounded-md border border-rule-strong bg-surface text-base" />
                </div>
                <div>
                    <label htmlFor="studentId" className="block text-sm font-semibold text-ink mb-1.5">Student ID</label>
                    <input id="studentId" value={studentId} onChange={e => setStudentId(e.target.value)} placeholder="e.g., JIS2026001" required className="w-full min-h-[44px] px-3.5 rounded-md border border-rule-strong bg-surface text-base" />
                </div>
                <PasswordField id="password" label="Password" value={password} onChange={setPassword} autoComplete="new-password" placeholder="Minimum 8 characters" />
                <PasswordField id="confirmPassword" label="Confirm password" value={confirm} onChange={setConfirm} autoComplete="new-password" placeholder="Re-enter password" />
                <label className="flex items-start gap-2.5 text-sm text-ink-2 cursor-pointer">
                    <input type="checkbox" checked={agreed} onChange={e => setAgreed(e.target.checked)} className="mt-1 w-4 h-4 accent-cobalt shrink-0" />
                    <span>I confirm I am a JIS University student and agree to follow community guidelines.</span>
                </label>
                <button type="submit" disabled={busy} className="btn-press min-h-[46px] rounded-md bg-cobalt text-sm font-semibold text-surface hover:bg-cobalt-hover disabled:opacity-55 cursor-pointer">
                    {busy ? "Creating account..." : "Create account & send code"}
                </button>
            </form>
            <div className="pt-4 border-t border-rule text-sm text-ink-2 text-center">
                Already have an account? <a href="/auth/login.html" className="font-semibold text-cobalt no-underline hover:underline">Sign in</a>
            </div>
        </AuthShell>
    );
}

/* =====================================================
   3. VERIFY OTP PAGE
===================================================== */

export function VerifyPage() {
    const [email, setEmail] = useState(
        () => sessionStorage.getItem("signupEmail") || new URLSearchParams(window.location.search).get("email") || ""
    );
    const [code, setCode] = useState("");
    const [cooldown, setCooldown] = useState(0);
    const [busy, setBusy] = useState(false);
    const [alert, setAlert] = useState<{ tone: "error" | "warning" | "success"; text: string } | null>(null);

    useEffect(() => {
        if (cooldown <= 0) return;
        const t = window.setTimeout(() => setCooldown(c => c - 1), 1000);
        return () => window.clearTimeout(t);
    }, [cooldown]);

    const handleVerify = async (e: React.FormEvent) => {
        e.preventDefault();
        setAlert(null);
        if (!email.trim().includes("@")) return setAlert({ tone: "error", text: "Enter your registered email." });
        if (!/^\d{6}$/.test(code)) return setAlert({ tone: "error", text: "Enter the 6-digit verification code." });
        setBusy(true);
        const res = await api("/api/verify-otp", { method: "POST", body: { email: email.trim(), otp: code } });
        setBusy(false);
        if (!res.ok || !res.data.success) {
            return setAlert({ tone: "error", text: res.data.message || "Verification failed." });
        }
        sessionStorage.setItem("signupEmail", email.trim());
        window.location.href = "/auth/profile-setup.html";
    };

    const handleResend = async () => {
        setAlert(null);
        if (!email.trim().includes("@")) return setAlert({ tone: "error", text: "Enter your registered email first." });
        const res = await api<{ cooldownSeconds?: number; retryAfterSeconds?: number }>("/api/send-otp", {
            method: "POST",
            body: { email: email.trim() }
        });
        if (!res.ok || !res.data.success) {
            if (res.data.retryAfterSeconds) setCooldown(res.data.retryAfterSeconds);
            return setAlert({ tone: "error", text: res.data.message || "Could not resend code." });
        }
        setCooldown(res.data.cooldownSeconds || 30);
        setAlert({ tone: "success", text: "A new 6-digit verification code has been sent." });
    };

    return (
        <AuthShell
            image="/assets/campus-3-960.jpg"
            imageCaption="Confirm your email address."
            title="Verify email"
            subtitle="Enter the 6-digit code sent to your inbox. Codes remain valid for 5 minutes."
            step={2}
        >
            <InlineAlert alert={alert} />
            <form onSubmit={handleVerify} className="flex flex-col gap-4" noValidate>
                <div>
                    <label htmlFor="verifyEmail" className="block text-sm font-semibold text-ink mb-1.5">Email address</label>
                    <input id="verifyEmail" type="email" value={email} onChange={e => setEmail(e.target.value)} required className="w-full min-h-[44px] px-3.5 rounded-md border border-rule-strong bg-surface text-base" />
                </div>
                <div>
                    <label htmlFor="verificationCode" className="block text-sm font-semibold text-ink mb-1.5">6-digit code</label>
                    <input
                        id="verificationCode"
                        inputMode="numeric"
                        autoComplete="one-time-code"
                        maxLength={6}
                        value={code}
                        onChange={e => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                        placeholder="000000"
                        className="w-full min-h-[48px] px-3.5 rounded-md border border-rule-strong bg-surface font-mono text-2xl font-semibold text-center tracking-[0.35em]"
                    />
                </div>
                <button type="submit" disabled={busy} className="btn-press min-h-[46px] rounded-md bg-cobalt text-sm font-semibold text-surface hover:bg-cobalt-hover disabled:opacity-55 cursor-pointer">
                    {busy ? "Verifying..." : "Verify email"}
                </button>
                <div className="flex items-center justify-between text-xs text-ink-muted">
                    <span>Didn't receive a code?</span>
                    <button
                        type="button"
                        disabled={cooldown > 0}
                        onClick={handleResend}
                        className="font-semibold text-cobalt hover:underline disabled:opacity-50 bg-transparent border-0 p-0 cursor-pointer"
                    >
                        {cooldown > 0 ? `Resend in ${cooldown}s` : "Resend code"}
                    </button>
                </div>
            </form>
        </AuthShell>
    );
}

/* =====================================================
   4. PROFILE SETUP PAGE
===================================================== */

export function ProfileSetupPage() {
    const [fullName, setFullName] = useState("");
    const [department, setDepartment] = useState("");
    const [course, setCourse] = useState("");
    const [semester, setSemester] = useState("");
    const [section, setSection] = useState("");
    const [bio, setBio] = useState("");
    const [mode, setMode] = useState<"onboarding" | "session">("onboarding");
    const [locked, setLocked] = useState(false);
    const [done, setDone] = useState(false);
    const [busy, setBusy] = useState(false);
    const [alert, setAlert] = useState<{ tone: "error" | "warning" | "success"; text: string; actionHref?: string; actionLabel?: string } | null>(null);

    useEffect(() => {
        (async () => {
            const res = await api<{ mode: "onboarding" | "session"; user: User }>("/api/onboarding-status");
            if (!res.ok || !res.data.success) {
                setLocked(true);
                setAlert({
                    tone: "warning",
                    text: res.data.message || "Your profile setup session expired.",
                    actionHref: "/auth/verify.html",
                    actionLabel: "Verify email again →"
                });
                return;
            }
            setMode(res.data.mode);
            const u = res.data.user;
            if (u.fullName) setFullName(u.fullName);
            if (u.department) setDepartment(u.department);
            if (u.course) setCourse(u.course);
            if (u.semester) setSemester(u.semester);
            if (u.section) setSection(u.section);
            if (u.bio) setBio(u.bio);
        })();
    }, []);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setAlert(null);
        setBusy(true);
        const res = await api<{ accountStatus: string }>("/api/profile-setup", {
            method: "PATCH",
            body: { fullName, department, course, semester, section, bio }
        });
        setBusy(false);
        if (!res.ok || !res.data.success) {
            return setAlert({ tone: "error", text: res.data.message || "Could not save profile." });
        }
        if (res.data.accountStatus === "approved") {
            window.location.href = "/campus.html#profile";
            return;
        }
        setDone(true);
    };

    return (
        <AuthShell
            image="/assets/campus-1-1400.jpg"
            imageCaption="Complete your student profile."
            title="Profile setup"
            subtitle="Your academic details help campus administrators verify your registration."
            step={3}
        >
            {done ? (
                <div className="bg-surface border border-rule rounded-xl p-6 flex flex-col gap-4">
                    <h2 className="font-serif text-2xl font-normal m-0 text-ink">Application submitted</h2>
                    <p className="text-sm text-ink-2 m-0 leading-relaxed">
                        Your email is verified and your profile is complete. An Unisphere administrator will review and approve your account before you can enter.
                    </p>
                    <div className="flex flex-wrap gap-2.5">
                        <a href="/index.html" className="btn-press inline-flex items-center min-h-[42px] px-4 rounded-md bg-cobalt text-sm font-semibold text-surface no-underline">Return Home</a>
                        <a href="/auth/login.html" className="btn-press inline-flex items-center min-h-[42px] px-4 rounded-md border border-rule-strong bg-surface text-sm font-semibold text-ink no-underline">Sign in</a>
                    </div>
                </div>
            ) : (
                <>
                    <InlineAlert alert={alert} />
                    <form onSubmit={handleSubmit} className="flex flex-col gap-3.5" noValidate>
                        <div>
                            <label htmlFor="fullName" className="block text-sm font-semibold text-ink mb-1">Full name</label>
                            <input id="fullName" required value={fullName} onChange={e => setFullName(e.target.value)} className="w-full min-h-[44px] px-3.5 rounded-md border border-rule-strong bg-surface text-base" />
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                                <label htmlFor="department" className="block text-sm font-semibold text-ink mb-1">Department</label>
                                <select id="department" required value={department} onChange={e => setDepartment(e.target.value)} className="w-full min-h-[44px] px-3 rounded-md border border-rule-strong bg-surface text-sm">
                                    <option value="">Select department</option>
                                    <option value="Computer Science">Computer Science</option>
                                    <option value="Information Technology">Information Technology</option>
                                    <option value="Electronics & Communication">Electronics &amp; Communication</option>
                                    <option value="Electrical Engineering">Electrical Engineering</option>
                                    <option value="Mechanical Engineering">Mechanical Engineering</option>
                                    <option value="Civil Engineering">Civil Engineering</option>
                                    <option value="Management">Management</option>
                                    <option value="Pharmacy">Pharmacy</option>
                                    <option value="Other">Other</option>
                                </select>
                            </div>
                            <div>
                                <label htmlFor="course" className="block text-sm font-semibold text-ink mb-1">Course</label>
                                <select id="course" required value={course} onChange={e => setCourse(e.target.value)} className="w-full min-h-[44px] px-3 rounded-md border border-rule-strong bg-surface text-sm">
                                    <option value="">Select course</option>
                                    <option value="B.Tech">B.Tech</option>
                                    <option value="BCA">BCA</option>
                                    <option value="BBA">BBA</option>
                                    <option value="MCA">MCA</option>
                                    <option value="MBA">MBA</option>
                                    <option value="B.Pharm">B.Pharm</option>
                                    <option value="M.Tech">M.Tech</option>
                                    <option value="Diploma">Diploma</option>
                                </select>
                            </div>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                                <label htmlFor="semester" className="block text-sm font-semibold text-ink mb-1">Semester</label>
                                <select id="semester" required value={semester} onChange={e => setSemester(e.target.value)} className="w-full min-h-[44px] px-3 rounded-md border border-rule-strong bg-surface text-sm">
                                    <option value="">Select semester</option>
                                    {["1", "2", "3", "4", "5", "6", "7", "8"].map(s => <option key={s} value={s}>Semester {s}</option>)}
                                </select>
                            </div>
                            <div>
                                <label htmlFor="section" className="block text-sm font-semibold text-ink mb-1">Section</label>
                                <input id="section" required maxLength={10} value={section} onChange={e => setSection(e.target.value)} placeholder="e.g., A" className="w-full min-h-[44px] px-3.5 rounded-md border border-rule-strong bg-surface text-base" />
                            </div>
                        </div>
                        <div>
                            <div className="flex justify-between mb-1">
                                <label htmlFor="bio" className="text-sm font-semibold text-ink">Short bio (optional)</label>
                                <span className="font-mono text-xs text-ink-muted tabular-nums">{bio.length} / 300</span>
                            </div>
                            <textarea id="bio" maxLength={300} rows={3} value={bio} onChange={e => setBio(e.target.value)} className="w-full p-3 rounded-md border border-rule-strong bg-surface text-sm" />
                        </div>
                        <button type="submit" disabled={busy || locked} className="btn-press min-h-[46px] rounded-md bg-cobalt text-sm font-semibold text-surface hover:bg-cobalt-hover disabled:opacity-55 cursor-pointer">
                            {busy ? "Saving..." : mode === "session" ? "Save profile changes" : "Submit profile for review"}
                        </button>
                    </form>
                </>
            )}
        </AuthShell>
    );
}
