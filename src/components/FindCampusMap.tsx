import { useState } from "react";
import { ArrowSquareOut, Check, Copy, MapPin, NavigationArrow } from "@phosphor-icons/react";
import { JIS_CAMPUS_LOCATION } from "../lib/api";
import { useToast } from "./ui";

export function FindCampusMap() {
    const { toast } = useToast();
    const [copied, setCopied] = useState(false);

    const handleCopy = async () => {
        try {
            await navigator.clipboard.writeText(JIS_CAMPUS_LOCATION.fullAddress);
            setCopied(true);
            toast("Campus address copied to clipboard.", "success");
            window.setTimeout(() => setCopied(false), 2200);
        } catch {
            toast(JIS_CAMPUS_LOCATION.fullAddress, "info");
        }
    };

    return (
        <section id="location" aria-labelledby="findCampusHeading" className="border-b border-rule py-16 lg:py-24 bg-paper">
            <div className="max-w-[1320px] mx-auto px-5 sm:px-6">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
                    <div className="lg:col-span-4 flex flex-col justify-between gap-6">
                        <div>
                            <h2
                                id="findCampusHeading"
                                className="font-serif text-3xl sm:text-4xl font-normal tracking-[-0.025em] leading-[1.08] text-ink m-0"
                            >
                                Find JIS University.
                            </h2>
                            <p className="text-ink-2 text-base mt-3 mb-0 leading-relaxed">
                                Located along Nilgunj Road in Agarpara, North 24 Parganas, easily reached from Agarpara railway station and BT Road.
                            </p>
                        </div>

                        <address className="not-italic bg-surface border border-rule rounded-xl p-5 flex flex-col gap-3">
                            <div className="flex items-start gap-3">
                                <MapPin size={20} weight="fill" className="text-terracotta shrink-0 mt-0.5" />
                                <div>
                                    <p className="font-semibold text-ink m-0">{JIS_CAMPUS_LOCATION.name}</p>
                                    <p className="text-sm text-ink-2 mt-0.5 mb-0">{JIS_CAMPUS_LOCATION.street}</p>
                                    <p className="text-sm text-ink-2 mt-0.5 mb-0">{JIS_CAMPUS_LOCATION.cityLine}</p>
                                </div>
                            </div>

                            <div className="pt-3 border-t border-rule flex flex-col gap-2">
                                <a
                                    href={JIS_CAMPUS_LOCATION.directionsUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="btn-press inline-flex items-center justify-center gap-1.5 w-full min-h-[42px] px-4 rounded-md bg-cobalt text-xs font-semibold text-surface no-underline hover:bg-cobalt-hover"
                                >
                                    <NavigationArrow size={15} weight="fill" />
                                    <span>Get directions</span>
                                </a>

                                <div className="grid grid-cols-2 gap-2">
                                    <button
                                        type="button"
                                        onClick={handleCopy}
                                        className="btn-press inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3 rounded-md border border-rule-strong bg-surface text-xs font-semibold text-ink hover:bg-paper-warm cursor-pointer"
                                    >
                                        {copied ? <Check size={15} className="text-forest" /> : <Copy size={15} />}
                                        <span>{copied ? "Copied" : "Copy address"}</span>
                                    </button>

                                    <a
                                        href={JIS_CAMPUS_LOCATION.mapsUrl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="btn-press inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3 rounded-md border border-rule-strong bg-surface text-xs font-semibold text-ink no-underline hover:bg-paper-warm"
                                    >
                                        <ArrowSquareOut size={15} />
                                        <span>Google Maps</span>
                                    </a>
                                </div>
                            </div>
                        </address>

                        <p className="text-xs text-ink-muted m-0 leading-relaxed">
                            Campus listing verified against JIS University Agarpara (not the Sarat Bose Road head office or Kalyani campus).
                        </p>
                    </div>

                    <div className="lg:col-span-8">
                        <div className="rounded-xl overflow-hidden border border-rule bg-paper-warm h-[360px] sm:h-[440px] lg:h-[480px] relative">
                            <iframe
                                title="Google Map showing JIS University, 81 Nilgunj Road, Agarpara, Kolkata 700109"
                                src={JIS_CAMPUS_LOCATION.embedUrl}
                                className="w-full h-full border-0 block"
                                loading="lazy"
                                referrerPolicy="no-referrer-when-downgrade"
                                allowFullScreen
                            />
                        </div>
                        <p className="text-xs text-ink-muted mt-2.5 mb-0">
                            If the embedded map is blocked by your network, use the{" "}
                            <a
                                href={JIS_CAMPUS_LOCATION.mapsUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-cobalt underline"
                            >
                                direct Google Maps listing
                            </a>{" "}
                            or{" "}
                            <a
                                href={JIS_CAMPUS_LOCATION.directionsUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-cobalt underline"
                            >
                                Get directions
                            </a>
                            .
                        </p>
                    </div>
                </div>
            </div>
        </section>
    );
}
