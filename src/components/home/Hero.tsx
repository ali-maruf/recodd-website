"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import { useEffect, useState } from "react";
import { useContent } from "@/components/ContentProvider";
import { useIsDesktop, useReducedMotion } from "@/lib/useReducedMotion";
import MagneticButton from "@/components/MagneticButton";
import RegistrationMarks from "@/components/RegistrationMarks";
import { resolveReel } from "@/lib/reel";
import { youtubeEmbed } from "@/lib/youtube";
import ReelVideo from "@/components/ReelVideo";
import SiteComposition from "@/components/SiteComposition";
import HeroBlocks from "@/components/home/HeroBlocks";
import KineticHeadline from "@/components/KineticHeadline";
import { timelineNote } from "@/lib/timeline";

// The shader is the heaviest thing on the site. It never blocks first paint.
const HeroShader = dynamic(() => import("@/components/HeroShader"), {
  ssr: false,
  loading: () => null,
});

/**
 * What sits behind the hero copy. "blocks" is the falling-blocks canvas;
 * "reel" brings back the showreel set in Admin → Videos (poster, video and
 * shader), which is kept below untouched.
 */
const BACKDROP: "blocks" | "reel" = "blocks";

export default function Hero() {
  const content = useContent();
  const { hero } = content.home;
  const reel = resolveReel(BACKDROP === "reel" ? hero.reel : { ...hero.reel, muxPlaybackId: "", youtubeUrl: "", src: "", poster: "" });
  const isDesktop = useIsDesktop(768);
  const reduced = useReducedMotion();
  const [shaderReady, setShaderReady] = useState(false);

  // Mount WebGL only after the browser is idle and only where it earns its
  // weight: desktop, motion allowed. A YouTube showreel can't feed a WebGL
  // texture (cross-origin iframe), so it plays as a plain background.
  // Only when there is footage to run through it: with no showreel the
  // hero stays a still poster and the GPU does nothing.
  const wantsShader = isDesktop && !reduced && reel.kind === "file";
  useEffect(() => {
    if (!wantsShader) return;

    // The 3D library is ~150 KB of script to parse. Skip it where it would
    // cost more than it gives: data saver on, or a low-core machine. Those
    // visitors get the same footage as a plain silent loop.
    const nav = navigator as Navigator & { connection?: { saveData?: boolean } };
    if (nav.connection?.saveData || (navigator.hardwareConcurrency ?? 8) <= 4) return;

    let idle = 0;
    const go = () => setShaderReady(true);
    // Wait for the page to finish loading first, so parsing it can never
    // compete with the content a visitor is waiting on.
    const start = () => {
      if (typeof window.requestIdleCallback === "function") {
        idle = window.requestIdleCallback(go, { timeout: 2500 });
      } else {
        idle = window.setTimeout(go, 1200);
      }
    };

    if (document.readyState === "complete") start();
    else window.addEventListener("load", start, { once: true });

    return () => {
      window.removeEventListener("load", start);
      if (typeof window.cancelIdleCallback === "function") window.cancelIdleCallback(idle);
      else window.clearTimeout(idle);
    };
  }, [wantsShader]);

  const hasBackdrop = reel.kind !== "none" || Boolean(reel.poster);

  return (
    <section
      className="relative overflow-hidden bg-void pb-14 pt-28 md:pb-20 md:pt-44"
      data-section="01"
      data-section-label="HERO"
      aria-labelledby="hero-title"
    >
      {/* Poster underneath — this is the LCP element, not the video. */}
      <div className="absolute inset-0 bg-carbon" aria-hidden="true">
        {reel.poster && (
          <Image
            src={reel.poster}
            alt=""
            fill
            priority
            sizes="100vw"
            className="object-cover"
          />
        )}
      </div>

      {/* Uploaded file without the shader (mobile): a plain silent loop.
          Reduced motion keeps the still poster. */}
      {reel.kind === "file" && !reduced && (!wantsShader || !shaderReady) && (
        <video
          className="absolute inset-0 h-full w-full object-cover"
          src={reel.src}
          poster={reel.poster || undefined}
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
          aria-hidden="true"
        />
      )}

      {/* YouTube showreel: a chromeless background loop, scaled to cover. */}
      {reel.kind === "youtube" && !reduced && (
        <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
          <iframe
            src={youtubeEmbed(reel.id, "background")}
            title="Showreel"
            tabIndex={-1}
            allow="autoplay; encrypted-media"
            className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2"
            style={{ border: 0, width: "max(100vw, 177.78svh)", height: "max(100svh, 56.25vw)" }}
          />
        </div>
      )}

      {/* Mux showreel: Mux Player as a silent background loop. */}
      {reel.kind === "mux" && !reduced && (
        <div className="pointer-events-none absolute inset-0 [&_mux-player]:h-full [&_mux-player]:w-full" aria-hidden="true">
          <ReelVideo
            source={hero.reel}
            title="Showreel"
            autoPlay
            muted
            loop
            className="h-full w-full object-cover"
          />
        </div>
      )}

      {shaderReady && wantsShader && (
        <div className="absolute inset-0" aria-hidden="true">
          <HeroShader videoSrc={reel.kind === "file" ? reel.src : undefined} />
        </div>
      )}

      {BACKDROP === "blocks" && (
        <>
          <HeroBlocks />
          {/* Darker on the side the headline sits, so it stays readable. */}
          <div className="hero-veil pointer-events-none absolute inset-0" aria-hidden="true" />
        </>
      )}

      {/* With footage behind it, the copy needs a floor to stand on. */}
      {hasBackdrop && <div className="pointer-events-none absolute inset-0 bg-void/75" aria-hidden="true" />}
      <RegistrationMarks />

      <div className="wrap relative z-30">
        <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-10">
          <div className="hero-copy lg:col-span-6">
            <p className="hero-eyebrow t-label mb-6 flex items-center gap-3 text-voltage-yellow">
              <span className="rec-dot block h-2.5 w-2.5 bg-signal-red" aria-hidden="true" />
              {hero.eyebrow}
            </p>

            <h1 id="hero-title" className="hero-h1 t-display t-d1 text-paper">
              {/* Real text from the first byte; the words only slide into
                  place, so the offer is readable the moment it lands. */}
              <KineticHeadline text={hero.headline} mark="oddest" delay={80} />
            </h1>

            <p className="hero-after t-lead mt-7 max-w-xl text-paper/80">{hero.sub}</p>

            <div className="hero-after mt-9 flex flex-wrap gap-4">
              <MagneticButton href={hero.primaryCta.href} variant="red">
                {hero.primaryCta.label}
              </MagneticButton>
              <MagneticButton href={hero.secondaryCta.href} variant="outline">
                {hero.secondaryCta.label}
              </MagneticButton>
            </div>
          </div>

          {/* The thing being sold, drawn on the two screens it has to work on. */}
          <div className="lg:col-span-6 lg:pl-6">
            <SiteComposition
              url={content.website.mock.url}
              image={content.website.mock.image}
              imageMobile={content.website.mock.imageMobile}
              label={content.website.mock.label}
              priority
              entrance
            />
          </div>
        </div>

        {/* The four things people want to know before they read anything. */}
        {hero.trust.length > 0 && (
          <ul
            className={`hero-after mt-12 grid gap-px border-[3px] border-paper/25 bg-paper/25 sm:grid-cols-2 ${
              hero.trust.length === 3 ? "lg:grid-cols-3" : "lg:grid-cols-4"
            }`}
          >
            {hero.trust.map((item) => (
              <li key={item} className="t-label flex items-center gap-2.5 bg-void px-4 py-3.5 text-paper/75">
                <span className="block h-2 w-2 shrink-0 bg-voltage-yellow" aria-hidden="true" />
                {item}
              </li>
            ))}
          </ul>
        )}
        {timelineNote(content) && <p className="t-label mt-4 leading-relaxed text-paper/60">{timelineNote(content)}</p>}
      </div>
    </section>
  );
}
