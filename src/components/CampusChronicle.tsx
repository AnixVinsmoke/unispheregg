import React, { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowLeft, ArrowRight, ArrowUpRight } from "@phosphor-icons/react";
import { prefersReducedMotion } from "../lib/api";

gsap.registerPlugin(ScrollTrigger);

interface Scene {
    id: string;
    index: string;
    title: string;
    location: string;
    caption: string;
    image: string;
    mobileImage?: string;
    alt: string;
    destinationLabel: string;
    destinationHref: string;
}

const SCENES: Scene[] = [
    {
        id: "courtyard",
        index: "01",
        title: "Morning walk across the brick courtyard",
        location: "Main Approach · Block A",
        caption:
            "Every semester begins on the sunlit brick walkway leading into the twelve-story academic tower. Inside the campus feed, students trade class updates, lab notes, and society announcements.",
        image: "/assets/campus-1-1400.jpg",
        mobileImage: "/assets/campus-1-720.jpg",
        alt: "Students walking across the brick-paved courtyard toward the JIS University Agarpara main building",
        destinationLabel: "Open Campus Feed",
        destinationHref: "/campus.html#feed"
    },
    {
        id: "bluehour",
        index: "02",
        title: "Blue hour at the illuminated tower",
        location: "Main Entrance · Evening Sessions",
        caption:
            "When late-afternoon lectures wrap up and the golden entrance mural lights up, auditoriums and labs shift into tech expos, workshops, and student talks.",
        image: "/assets/campus-2-960.jpg",
        alt: "JIS University Agarpara tower and golden Buddha entrance mural illuminated at twilight",
        destinationLabel: "Explore Events",
        destinationHref: "/campus.html#events"
    },
    {
        id: "lawn",
        index: "03",
        title: "Palm-lined avenue and the north lawn",
        location: "Campus Grounds · Student Societies",
        caption:
            "From robotics teams to photography walks and campus radio, student clubs bring together departments across B.Tech, BCA, BBA, Pharmacy, and Management.",
        image: "/assets/campus-3-960.jpg",
        alt: "Wide view of the green north lawn, palm trees, and main academic facade at JIS University Agarpara",
        destinationLabel: "Browse Clubs",
        destinationHref: "/campus.html#clubs"
    }
];

export function CampusChronicle() {
    const [activeIdx, setActiveIdx] = useState(0);
    const touchStartX = useRef<number | null>(null);
    const sectionRef = useRef<HTMLElement | null>(null);
    const mediaRef = useRef<HTMLImageElement | null>(null);
    const copyRef = useRef<HTMLDivElement | null>(null);
    const isFirstRender = useRef(true);

    const scene = SCENES[activeIdx];

    const goPrev = () => setActiveIdx(i => (i === 0 ? SCENES.length - 1 : i - 1));
    const goNext = () => setActiveIdx(i => (i === SCENES.length - 1 ? 0 : i + 1));

    // ScrollTrigger entrance (respects reduced motion)
    useEffect(() => {
        const el = sectionRef.current;
        if (!el) return;
        const mm = gsap.matchMedia();
        mm.add("(prefers-reduced-motion: no-preference)", () => {
            gsap.from(el.querySelectorAll("[data-chronicle-reveal]"), {
                y: 22,
                opacity: 0,
                duration: 0.55,
                stagger: 0.08,
                ease: "power3.out",
                clearProps: "transform,opacity",
                scrollTrigger: {
                    trigger: el,
                    start: "top 82%",
                    once: true
                }
            });
        });
        return () => mm.revert();
    }, []);

    // Purposeful composition transition when switching scenes
    useEffect(() => {
        if (isFirstRender.current) {
            isFirstRender.current = false;
            return;
        }
        if (prefersReducedMotion()) return;
        const ctx = gsap.context(() => {
            if (mediaRef.current) {
                gsap.fromTo(
                    mediaRef.current,
                    { opacity: 0.4, scale: 1.035 },
                    { opacity: 1, scale: 1, duration: 0.42, ease: "power3.out", clearProps: "transform,opacity" }
                );
            }
            if (copyRef.current) {
                gsap.fromTo(
                    copyRef.current,
                    { opacity: 0, y: 10 },
                    { opacity: 1, y: 0, duration: 0.3, ease: "power2.out", clearProps: "transform,opacity" }
                );
            }
        }, sectionRef);
        return () => ctx.revert();
    }, [activeIdx]);

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === "ArrowLeft") {
            e.preventDefault();
            goPrev();
        } else if (e.key === "ArrowRight") {
            e.preventDefault();
            goNext();
        }
    };

    return (
        <section
            ref={sectionRef}
            id="campus"
            aria-label="JIS University Agarpara campus chronicle"
            className="border-b border-rule py-16 lg:py-24 bg-surface"
            onKeyDown={handleKeyDown}
        >
            <div className="max-w-[1320px] mx-auto px-5 sm:px-6">
                <div className="flex flex-wrap items-end justify-between gap-6 mb-8" data-chronicle-reveal>
                    <div className="max-w-xl">
                        <h2 className="font-serif text-3xl sm:text-4xl lg:text-[2.75rem] font-normal tracking-[-0.025em] leading-[1.08] text-ink m-0">
                            Three moments around Agarpara.
                        </h2>
                    </div>

                    <div className="flex items-center gap-2">
                        <span className="font-mono text-xs text-ink-muted mr-2 tabular-nums">
                            {scene.index} / 0{SCENES.length}
                        </span>
                        <button
                            type="button"
                            onClick={goPrev}
                            aria-label="Previous campus scene"
                            className="btn-press inline-flex items-center justify-center w-10 h-10 rounded-xl border border-rule-strong bg-surface text-ink hover:bg-field cursor-pointer"
                        >
                            <ArrowLeft size={17} />
                        </button>
                        <button
                            type="button"
                            onClick={goNext}
                            aria-label="Next campus scene"
                            className="btn-press inline-flex items-center justify-center w-10 h-10 rounded-xl border border-rule-strong bg-surface text-ink hover:bg-field cursor-pointer"
                        >
                            <ArrowRight size={17} />
                        </button>
                    </div>
                </div>

                <div
                    data-chronicle-reveal
                    className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch"
                    onTouchStart={e => {
                        touchStartX.current = e.touches[0]?.clientX ?? null;
                    }}
                    onTouchEnd={e => {
                        if (touchStartX.current === null) return;
                        const delta = (e.changedTouches[0]?.clientX ?? 0) - touchStartX.current;
                        touchStartX.current = null;
                        if (Math.abs(delta) > 45) {
                            if (delta > 0) goPrev();
                            else goNext();
                        }
                    }}
                >
                    <figure className="lg:col-span-8 m-0 rounded-2xl overflow-hidden border border-rule bg-field aspect-[16/10] relative">
                        <picture>
                            {scene.mobileImage && (
                                <source media="(max-width: 720px)" srcSet={scene.mobileImage} />
                            )}
                            <img
                                ref={mediaRef}
                                key={scene.id}
                                src={scene.image}
                                alt={scene.alt}
                                className="w-full h-full object-cover object-center"
                                loading="lazy"
                            />
                        </picture>
                    </figure>

                    <div className="lg:col-span-4 flex flex-col justify-between bg-canvas border border-rule rounded-2xl p-6 sm:p-7">
                        <div ref={copyRef}>
                            <p className="font-mono text-xs uppercase tracking-[0.06em] text-terracotta-text m-0">
                                {scene.location}
                            </p>
                            <h3 className="font-serif text-2xl sm:text-[1.75rem] font-normal tracking-[-0.02em] leading-[1.18] text-ink mt-2.5 mb-3">
                                {scene.title}
                            </h3>
                            <p className="text-sm sm:text-[0.95rem] text-ink-2 leading-relaxed m-0">
                                {scene.caption}
                            </p>

                            <div className="mt-6">
                                <a
                                    href={scene.destinationHref}
                                    className="btn-press inline-flex items-center gap-2 min-h-[42px] px-4 rounded-xl bg-cobalt text-surface text-sm font-semibold no-underline hover:bg-cobalt-hover"
                                >
                                    <span>{scene.destinationLabel}</span>
                                    <ArrowUpRight size={16} />
                                </a>
                            </div>
                        </div>

                        <div className="pt-5 mt-6 border-t border-rule flex flex-col gap-1.5" role="tablist" aria-label="Select campus scene">
                            {SCENES.map((item, idx) => {
                                const isActive = idx === activeIdx;
                                return (
                                    <button
                                        key={item.id}
                                        type="button"
                                        role="tab"
                                        aria-selected={isActive}
                                        onClick={() => setActiveIdx(idx)}
                                        className={`flex items-center justify-between w-full text-left px-3 py-2.5 rounded-xl text-sm transition-colors cursor-pointer ${
                                            isActive
                                                ? "bg-surface text-cobalt font-semibold shadow-xs"
                                                : "text-ink-2 hover:bg-surface/70"
                                        }`}
                                    >
                                        <span className="truncate">{item.location}</span>
                                        <span className={`font-mono text-xs ${isActive ? "text-terracotta-text" : "text-ink-muted"}`}>
                                            {item.index}
                                        </span>
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
}
