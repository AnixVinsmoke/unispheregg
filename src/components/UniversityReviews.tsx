import React, { useEffect, useState } from "react";
import { ArrowSquareOut, PencilSimple, Star, Trash } from "@phosphor-icons/react";
import { api, formatShortDate, JIS_CAMPUS_LOCATION } from "../lib/api";
import type { GooglePlacesData, MyReview, PublicReview, User } from "../lib/types";
import { Badge, ConfirmDialog, useToast } from "./ui";

function StarRow({ rating, size = 16 }: { rating: number; size?: number }) {
    return (
        <span className="inline-flex items-center gap-0.5 text-ochre" aria-label={`${rating} out of 5 stars`}>
            {[1, 2, 3, 4, 5].map(n => (
                <Star key={n} size={size} weight={n <= Math.round(rating) ? "fill" : "regular"} />
            ))}
        </span>
    );
}

function ReviewCard({ review }: { review: PublicReview }) {
    const [expanded, setExpanded] = useState(false);
    const isLong = review.body.length > 260;
    const displayBody = isLong && !expanded ? `${review.body.slice(0, 260).trim()}…` : review.body;
    const meta = [review.department, review.course].filter(Boolean).join(" · ");

    return (
        <article className="bg-surface border border-rule rounded-xl p-6 flex flex-col justify-between gap-4">
            <div>
                <div className="flex items-center justify-between gap-3 mb-3">
                    <div className="flex items-center gap-2">
                        <StarRow rating={review.rating} />
                        <span className="font-mono text-xs font-semibold text-ink tabular-nums">
                            {review.rating}.0 / 5
                        </span>
                    </div>
                    <time className="font-mono text-xs text-ink-muted" dateTime={review.updatedAt}>
                        {formatShortDate(review.updatedAt)}
                    </time>
                </div>

                {review.title && (
                    <h3 className="font-serif text-xl font-normal text-ink m-0 mb-2 leading-snug">
                        {review.title}
                    </h3>
                )}

                <p className="text-[0.95rem] text-ink-2 leading-relaxed m-0 whitespace-pre-wrap break-words">
                    {displayBody}
                </p>

                {isLong && (
                    <button
                        type="button"
                        onClick={() => setExpanded(e => !e)}
                        className="mt-2 text-xs font-semibold text-cobalt hover:underline bg-transparent border-0 p-0 cursor-pointer"
                    >
                        {expanded ? "Show less" : "Read full review"}
                    </button>
                )}
            </div>

            <div className="pt-3 border-t border-rule flex items-center justify-between gap-2 text-xs text-ink-muted">
                <span className="font-semibold text-ink">{review.authorLabel}</span>
                <span>{meta || "Verified JIS Student"}</span>
            </div>
        </article>
    );
}

export function UniversityReviews({ user }: { user: User | null }) {
    const { toast } = useToast();
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [summary, setSummary] = useState<{ average: number | null; count: number }>({ average: null, count: 0 });
    const [reviews, setReviews] = useState<PublicReview[]>([]);
    const [googlePlaces, setGooglePlaces] = useState<GooglePlacesData | null>(null);

    const [myReview, setMyReview] = useState<MyReview | null>(null);
    const [formOpen, setFormOpen] = useState(false);
    const [rating, setRating] = useState(5);
    const [title, setTitle] = useState("");
    const [body, setBody] = useState("");
    const [publicConsent, setPublicConsent] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [formError, setFormError] = useState<string | null>(null);
    const [confirmWithdraw, setConfirmWithdraw] = useState(false);

    const loadPublicReviews = async () => {
        setLoading(true);
        setError(null);
        const res = await api<{
            summary: { average: number | null; count: number };
            reviews: PublicReview[];
            googlePlaces: GooglePlacesData | null;
        }>("/api/reviews");
        setLoading(false);
        if (!res.ok || !res.data.success) {
            setError(res.data.message || "Could not load student reviews right now.");
            return;
        }
        setSummary(res.data.summary);
        setReviews(res.data.reviews || []);
        setGooglePlaces(res.data.googlePlaces || null);
    };

    const loadMyReview = async () => {
        if (!user) {
            setMyReview(null);
            return;
        }
        const res = await api<{ review: MyReview | null }>("/api/reviews/mine");
        if (res.ok && res.data.success && res.data.review) {
            const r = res.data.review;
            setMyReview(r);
            setRating(r.rating);
            setTitle(r.title);
            setBody(r.body);
            setPublicConsent(r.publicConsent);
        } else {
            setMyReview(null);
        }
    };

    useEffect(() => {
        loadPublicReviews();
    }, []);

    useEffect(() => {
        loadMyReview();
    }, [user?.id]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setFormError(null);
        if (body.trim().length < 20) {
            setFormError("Please write at least 20 characters about your experience at JIS University.");
            return;
        }
        if (!publicConsent) {
            setFormError("Please confirm consent to display your review publicly on JIS Campus.");
            return;
        }
        setSubmitting(true);
        const res = await api<{ review: MyReview }>(myReview ? "/api/reviews/mine" : "/api/reviews", {
            method: myReview ? "PUT" : "POST",
            body: { rating, title: title.trim(), body: body.trim(), publicConsent }
        });
        setSubmitting(false);
        if (!res.ok || !res.data.success) {
            setFormError(res.data.message || "Could not submit your review.");
            return;
        }
        setMyReview(res.data.review);
        setFormOpen(false);
        toast("Review submitted for administrator moderation.", "success");
        await loadPublicReviews();
    };

    const handleWithdraw = async () => {
        const res = await api("/api/reviews/mine", { method: "DELETE" });
        if (res.ok) {
            setMyReview(null);
            setTitle("");
            setBody("");
            setPublicConsent(false);
            setFormOpen(false);
            toast("Your review has been withdrawn.", "success");
            await loadPublicReviews();
        }
    };

    return (
        <section id="reviews" aria-labelledby="reviewsHeading" className="border-b border-rule py-16 lg:py-24 bg-surface-subtle">
            <div className="max-w-[1320px] mx-auto px-5 sm:px-6">
                <div className="flex flex-wrap items-end justify-between gap-6 pb-8 border-b border-rule">
                    <div className="max-w-2xl">
                        <h2
                            id="reviewsHeading"
                            className="font-serif text-3xl sm:text-4xl font-normal tracking-[-0.025em] leading-[1.08] text-ink m-0"
                        >
                            Student perspectives on JIS University, Agarpara.
                        </h2>
                        <p className="text-ink-2 text-base mt-3 mb-0">
                            Moderated first-party reviews written by verified JIS Campus students — kept separate from external Google listings.
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                        {summary.count > 0 && summary.average !== null && (
                            <div className="bg-surface border border-rule rounded-lg px-4 py-2.5 flex items-center gap-3">
                                <span className="font-serif text-2xl font-medium text-ink tabular-nums">
                                    {summary.average.toFixed(1)}
                                </span>
                                <div>
                                    <StarRow rating={summary.average} size={14} />
                                    <div className="text-xs text-ink-muted mt-0.5 tabular-nums">
                                        {summary.count} approved student {summary.count === 1 ? "review" : "reviews"}
                                    </div>
                                </div>
                            </div>
                        )}

                        <a
                            href={googlePlaces?.googleMapsUri || JIS_CAMPUS_LOCATION.mapsUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn-press inline-flex items-center gap-1.5 min-h-[42px] px-4 rounded-md border border-rule-strong bg-surface text-xs font-semibold text-ink no-underline hover:bg-paper-warm"
                        >
                            <ArrowSquareOut size={15} />
                            <span>View Google listing</span>
                        </a>

                        {user ? (
                            <button
                                type="button"
                                onClick={() => setFormOpen(o => !o)}
                                className="btn-press inline-flex items-center gap-1.5 min-h-[42px] px-4 rounded-md bg-cobalt text-xs font-semibold text-surface hover:bg-cobalt-hover cursor-pointer"
                            >
                                <PencilSimple size={15} />
                                <span>{myReview ? "Manage my review" : "Write a student review"}</span>
                            </button>
                        ) : (
                            <a
                                href="/auth/login.html?next=%2Findex.html%23reviews"
                                className="btn-press inline-flex items-center gap-1.5 min-h-[42px] px-4 rounded-md bg-cobalt text-xs font-semibold text-surface no-underline hover:bg-cobalt-hover"
                            >
                                <span>Sign in to review</span>
                            </a>
                        )}
                    </div>
                </div>

                {/* SIGNED-IN STUDENT REVIEW STATUS & FORM */}
                {user && myReview && !formOpen && (
                    <div className="mt-6 bg-surface border border-rule rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
                        <div className="flex flex-wrap items-center gap-2.5 text-sm">
                            <span className="font-semibold text-ink">Your review:</span>
                            <Badge
                                tone={
                                    myReview.status === "approved"
                                        ? "forest"
                                        : myReview.status === "rejected"
                                            ? "crimson"
                                            : "ochre"
                                }
                            >
                                {myReview.status === "approved"
                                    ? "Published"
                                    : myReview.status === "rejected"
                                        ? "Not approved"
                                        : "Pending moderation"}
                            </Badge>
                            <span className="text-ink-2">{myReview.rating}/5</span>
                        </div>
                        <div className="flex items-center gap-2">
                            <button
                                type="button"
                                onClick={() => setFormOpen(true)}
                                className="btn-press min-h-[36px] px-3 rounded-md border border-rule-strong text-xs font-semibold text-ink hover:bg-paper-warm cursor-pointer"
                            >
                                Edit
                            </button>
                            <button
                                type="button"
                                onClick={() => setConfirmWithdraw(true)}
                                className="btn-press inline-flex items-center gap-1 min-h-[36px] px-3 rounded-md border border-crimson/30 bg-crimson-soft text-xs font-semibold text-crimson cursor-pointer"
                            >
                                <Trash size={14} /> Withdraw
                            </button>
                        </div>
                    </div>
                )}

                {user && formOpen && (
                    <form onSubmit={handleSubmit} className="mt-6 bg-surface border border-rule-strong rounded-xl p-6 max-w-2xl flex flex-col gap-4">
                        <div className="flex items-center justify-between">
                            <h3 className="font-serif text-xl font-normal m-0">
                                {myReview ? "Edit your JIS University review" : "Share your experience at JIS University, Agarpara"}
                            </h3>
                            <button
                                type="button"
                                onClick={() => setFormOpen(false)}
                                className="text-xs font-semibold text-ink-2 hover:text-ink bg-transparent border-0 cursor-pointer"
                            >
                                Close
                            </button>
                        </div>

                        <div>
                            <span className="block text-sm font-semibold text-ink mb-2">Rating (1–5)</span>
                            <div className="flex items-center gap-2" role="radiogroup" aria-label="Select rating out of 5">
                                {[1, 2, 3, 4, 5].map(n => (
                                    <button
                                        key={n}
                                        type="button"
                                        role="radio"
                                        aria-checked={rating === n}
                                        onClick={() => setRating(n)}
                                        className={`btn-press inline-flex items-center gap-1 min-h-[40px] px-3 rounded-md border text-sm font-semibold cursor-pointer ${
                                            rating === n
                                                ? "bg-ochre-soft border-ochre text-ochre"
                                                : "bg-surface border-rule-strong text-ink-2 hover:bg-paper-warm"
                                        }`}
                                    >
                                        <Star size={15} weight={n <= rating ? "fill" : "regular"} />
                                        <span>{n}</span>
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div>
                            <label htmlFor="reviewTitle" className="block text-sm font-semibold text-ink mb-1.5">
                                Headline (optional)
                            </label>
                            <input
                                id="reviewTitle"
                                value={title}
                                onChange={e => setTitle(e.target.value)}
                                maxLength={100}
                                placeholder="e.g., Supportive faculty and active tech clubs"
                                className="w-full min-h-[44px] px-3.5 rounded-md border border-rule-strong bg-surface text-sm text-ink"
                            />
                        </div>

                        <div>
                            <div className="flex items-center justify-between mb-1.5">
                                <label htmlFor="reviewBody" className="text-sm font-semibold text-ink">
                                    Your review
                                </label>
                                <span className="font-mono text-xs text-ink-muted tabular-nums">{body.length} / 1200</span>
                            </div>
                            <textarea
                                id="reviewBody"
                                value={body}
                                onChange={e => setBody(e.target.value)}
                                minLength={20}
                                maxLength={1200}
                                rows={4}
                                required
                                placeholder="Share specific, honest feedback about academics, labs, clubs, or campus life at Agarpara..."
                                className="w-full p-3.5 rounded-md border border-rule-strong bg-surface text-sm text-ink resize-y"
                            />
                        </div>

                        <label className="flex items-start gap-2.5 text-sm text-ink-2 cursor-pointer">
                            <input
                                type="checkbox"
                                checked={publicConsent}
                                onChange={e => setPublicConsent(e.target.checked)}
                                className="mt-1 w-4 h-4 accent-cobalt shrink-0"
                            />
                            <span>
                                I consent to publish this review publicly on JIS Campus with only my first name and department/course (my email and Student ID stay private). Reviews are moderated before appearing.
                            </span>
                        </label>

                        {formError && (
                            <div className="rounded-md border border-crimson/35 bg-crimson-soft px-3.5 py-2.5 text-sm text-crimson" role="alert">
                                {formError}
                            </div>
                        )}

                        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                            {myReview ? (
                                <button
                                    type="button"
                                    onClick={() => setConfirmWithdraw(true)}
                                    className="btn-press min-h-[42px] px-3.5 rounded-md border border-crimson/30 bg-crimson-soft text-xs font-semibold text-crimson cursor-pointer"
                                >
                                    Withdraw review
                                </button>
                            ) : <span />}

                            <button
                                type="submit"
                                disabled={submitting}
                                className="btn-press min-h-[42px] px-5 rounded-md bg-cobalt text-sm font-semibold text-surface hover:bg-cobalt-hover disabled:opacity-55 cursor-pointer"
                            >
                                {submitting ? "Submitting..." : "Submit for review"}
                            </button>
                        </div>
                    </form>
                )}

                {/* REVIEWS LIST / LOADING / EMPTY / ERROR */}
                <div className="mt-8">
                    {loading ? (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                            {[1, 2, 3].map(i => (
                                <div key={i} className="h-48 rounded-xl bg-paper-warm border border-rule animate-pulse" />
                            ))}
                        </div>
                    ) : error ? (
                        <div className="bg-surface border border-crimson/35 rounded-xl p-6 text-sm text-crimson">
                            {error}
                        </div>
                    ) : reviews.length > 0 ? (
                        <div className={`grid grid-cols-1 gap-5 ${reviews.length === 1 ? "max-w-2xl" : reviews.length === 2 ? "md:grid-cols-2" : "md:grid-cols-2 lg:grid-cols-3"}`}>
                            {reviews.map(review => (
                                <ReviewCard key={review.id} review={review} />
                            ))}
                        </div>
                    ) : (
                        <div className="bg-surface border border-dashed border-rule-strong rounded-xl p-8 sm:p-10 text-center max-w-2xl mx-auto">
                            <h3 className="font-serif text-2xl font-normal text-ink m-0">
                                No published student reviews yet.
                            </h3>
                            <p className="text-sm text-ink-2 mt-2 mb-5">
                                Be the first verified JIS University, Agarpara student to share an honest review, or read public ratings directly on Google Maps.
                            </p>
                            <div className="flex flex-wrap justify-center gap-3">
                                {user ? (
                                    <button
                                        type="button"
                                        onClick={() => setFormOpen(true)}
                                        className="btn-press min-h-[42px] px-4 rounded-md bg-cobalt text-sm font-semibold text-surface cursor-pointer"
                                    >
                                        Write the first review
                                    </button>
                                ) : (
                                    <a
                                        href="/auth/login.html?next=%2Findex.html%23reviews"
                                        className="btn-press inline-flex items-center min-h-[42px] px-4 rounded-md bg-cobalt text-sm font-semibold text-surface no-underline"
                                    >
                                        Sign in to write a review
                                    </a>
                                )}
                                <a
                                    href={JIS_CAMPUS_LOCATION.mapsUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="btn-press inline-flex items-center gap-1.5 min-h-[42px] px-4 rounded-md border border-rule-strong bg-surface text-sm font-semibold text-ink no-underline hover:bg-paper-warm"
                                >
                                    <ArrowSquareOut size={16} />
                                    <span>Read Google reviews</span>
                                </a>
                            </div>
                        </div>
                    )}
                </div>

                {/* OPTIONAL SEPARATE GOOGLE PLACES BLOCK (ONLY WHEN SERVER KEY CONFIGURED) */}
                {googlePlaces && (
                    <div className="mt-10 pt-8 border-t border-rule">
                        <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
                            <div>
                                <h3 className="font-serif text-xl font-normal text-ink m-0">
                                    Google listing summary · {googlePlaces.name}
                                </h3>
                                <p className="text-xs text-ink-muted mt-1 mb-0">
                                    Google rating ({googlePlaces.rating ?? "—"} / 5 across {googlePlaces.userRatingCount} Google ratings) — displayed separately from JIS Campus student reviews.
                                </p>
                            </div>
                            <a
                                href={googlePlaces.googleMapsUri}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-xs font-semibold text-cobalt underline"
                            >
                                See all on Google Maps
                            </a>
                        </div>
                    </div>
                )}
            </div>

            <ConfirmDialog
                open={confirmWithdraw}
                onOpenChange={setConfirmWithdraw}
                title="Withdraw your review?"
                message="Your review will be removed immediately from JIS Campus and from moderation."
                confirmLabel="Withdraw review"
                danger
                onConfirm={handleWithdraw}
            />
        </section>
    );
}
