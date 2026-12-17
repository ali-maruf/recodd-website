"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import KineticHeadline from "@/components/KineticHeadline";
import { initGsap } from "@/lib/gsap";
import { useReducedMotion } from "@/lib/useReducedMotion";
import { createWalk, liveReveal, LIVE_SCREEN, ROOM_W, SCENE_H, STAGES } from "@/components/studio-walk/walk.js";
import type { TicketProject } from "@/components/home/LivingStudio";

const STEPS = [
  { n: "01", title: "BRIEF", line: "What the business does, who it is for, how people book." },
  { n: "02", title: "WORDS", line: "The headline, the services and the button, in plain words." },
  { n: "03", title: "DESIGN", line: "Type, colour and layout, on a phone screen first." },
  { n: "04", title: "BUILD", line: "Fast pages, a tested enquiry form, then the big screen." },
  { n: "05", title: "LIVE", line: "A finished site from our portfolio." },
];

// How much page the walk takes up, in screen heights, while it is pinned.
const PIN_LENGTH = "+=400%";

// The scene sets its words in the site's body face (Inter Tight).
const bodyFont = () =>
  getComputedStyle(document.documentElement).getPropertyValue("--font-body").trim() || "system-ui, sans-serif";

const makeCanvas = (w: number, h: number) => {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c;
};

/**
 * HOME: THE STUDIO WALK.
 * The section pins while the visitor scrolls, and the scroll walks a courier
 * through five workstations: brief, words, design, build, live. Stop and it
 * holds; scroll back and it goes back. On phones the camera frames one
 * workstation at a time. With reduced motion nothing pins: the five stages
 * are shown as still pictures with their captions.
 *
 * The characters are fictional and say so. The finished site at the end is a
 * real published project (projects), labelled as it is on the work page.
 */
export default function StudioWalk({ projects }: { projects: TicketProject[] }) {
  const reduced = useReducedMotion();
  const [mounted, setMounted] = useState(false);
  const [stage, setStage] = useState(0);
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const stills = useRef<(HTMLCanvasElement | null)[]>([]);
  const reveal = useRef<HTMLDivElement>(null);
  const project = projects[0] ?? null;

  useEffect(() => setMounted(true), []);

  // The pinned, scroll-driven scene.
  useEffect(() => {
    if (!mounted || reduced || !canvas.current || !wrap.current) return;
    const walk = createWalk(canvas.current, { makeCanvas, family: bodyFont() });
    const progress = { current: 0 };
    const phone = window.matchMedia("(max-width: 767px)");
    let width = phone.matches ? ROOM_W : ROOM_W * 2;
    const onWidth = () => {
      width = phone.matches ? ROOM_W : ROOM_W * 2;
      wrap.current?.style.setProperty("--sw-aspect", String(width / SCENE_H));
    };
    onWidth();
    phone.addEventListener("change", onWidth);

    // The real project grows out of the Live screen until it fills the frame.
    const placeReveal = (left: number) => {
      const el = reveal.current;
      const cv = canvas.current;
      if (!el || !cv) return;
      const e = liveReveal(progress.current);
      el.dataset.state = e <= 0 ? "off" : e >= 1 ? "full" : "growing";
      if (e <= 0) return;
      const k = cv.clientWidth / width;
      const fw = cv.clientWidth;
      const fh = cv.clientHeight;
      const x = (LIVE_SCREEN.x - left) * k;
      const y = LIVE_SCREEN.y * k;
      el.style.left = `${x * (1 - e)}px`;
      el.style.top = `${y * (1 - e)}px`;
      el.style.width = `${LIVE_SCREEN.w * k + (fw - LIVE_SCREEN.w * k) * e}px`;
      el.style.height = `${LIVE_SCREEN.h * k + (fh - LIVE_SCREEN.h * k) * e}px`;
    };

    // Draw only while the scene is on screen and the tab is visible, so the
    // rest of the page (and phones in particular) is not paying for it.
    let frame = 0;
    let onScreen = false;
    const loop = (t: number) => {
      frame = 0;
      if (!onScreen || document.hidden) return;
      const { left } = walk.draw(progress.current, t, { width });
      placeReveal(left);
      frame = requestAnimationFrame(loop);
    };
    const run = () => {
      if (!frame && onScreen && !document.hidden) frame = requestAnimationFrame(loop);
    };
    const seen = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      run();
    });
    seen.observe(canvas.current);
    document.addEventListener("visibilitychange", run);

    const { gsap, ScrollTrigger } = initGsap();
    // revert() unwraps the pin-spacer when the effect is cleaned up, but React
    // removes the deleted subtree's topmost node before that. The outer div in
    // the markup is what keeps the unmount safe; see ScrubSection.
    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: wrap.current,
        start: "top top",
        end: PIN_LENGTH,
        pin: true,
        pinSpacing: true,
        scrub: 0.5,
        // Pins a frame early so touch scrolling doesn't jump at the start.
        anticipatePin: 1,
        invalidateOnRefresh: true,
        onUpdate: (self) => {
          progress.current = self.progress;
          setStage(Math.min(STAGES.length - 1, Math.floor(self.progress * STAGES.length)));
        },
      });
    }, wrap);

    return () => {
      cancelAnimationFrame(frame);
      seen.disconnect();
      document.removeEventListener("visibilitychange", run);
      phone.removeEventListener("change", onWidth);
      ctx.revert();
    };
  }, [mounted, reduced]);

  // Reduced motion: one still per stage, framed on its own workstation.
  useEffect(() => {
    if (!mounted || !reduced) return;
    let live = true;
    const paint = () =>
      stills.current.forEach((cv, i) => {
        if (!cv || !live) return;
        const walk = createWalk(cv, { makeCanvas, family: bodyFont() });
        walk.draw((i + 1) / STAGES.length - 0.0001, 0, { width: ROOM_W, centre: i * ROOM_W + ROOM_W / 2, animate: false });
      });
    paint();
    // Drawn once, so draw again when the typeface has loaded.
    document.fonts?.ready.then(paint);
    return () => {
      live = false;
    };
  }, [mounted, reduced]);

  const step = STEPS[stage];

  return (
    // Load-bearing wrapper: the pin moves the ref'd div into a pin-spacer, so
    // it must not be this component's topmost node. Without it, leaving the
    // home page throws "node to be removed is not a child of this node" and
    // the next page shows the crash screen.
    <div>
    <div ref={wrap} className="sw-wrap">
      <section className="sw bg-void" aria-labelledby="sw-title">
        <div className="wrap sw-inner">
          <div className="sw-head">
            <div>
              <p className="t-label mb-3 flex items-center gap-3 text-voltage-yellow">
                <span className="block h-2 w-2 bg-voltage-yellow" aria-hidden="true" />
                FICTIONAL DEMO · HOW A SITE GETS MADE
              </p>
              <h2 id="sw-title" className="t-display t-d2 text-paper">
                <KineticHeadline text="THE LIVING STUDIO" mark="living" />
              </h2>
            </div>

            {!reduced && (
              <div className="sw-progress">
                <ol className="sw-steps" aria-label="Progress through the studio">
                  {STEPS.map((s, i) => {
                    const state = i < stage ? "done" : i === stage ? "now" : "next";
                    return (
                      <li key={s.n} className="sw-step" data-state={state} aria-current={state === "now" ? "step" : undefined}>
                        <span className="sw-dot" aria-hidden="true" />
                        <span className="t-label sw-step-label">
                          <span className="tnum">{s.n}</span>
                          <span className="sw-step-name">{s.title}</span>
                        </span>
                      </li>
                    );
                  })}
                </ol>
                <p className="sw-caption">
                  <span className="t-label text-signal-red tnum">{step.n}</span>
                  <span className="sw-caption-line">{step.line}</span>
                </p>
              </div>
            )}
          </div>

          {reduced ? (
            <ol className="sw-stills">
              {STEPS.map((s, i) => (
                <li key={s.n} className="sw-still">
                  <div className="keep-night sw-frame">
                    {i === STEPS.length - 1 && project && (
                      <div className="sw-reveal" data-state="full">
                        <Image src={project.cover} alt={`The ${project.client} home page`} fill sizes="(max-width: 768px) 92vw, 30vw" className="object-cover object-top" />
                        <div className="sw-reveal-bar">
                          <span className="t-label bg-voltage-yellow px-2 py-1 text-void">{project.kind}</span>
                          <Link href={`/work/${project.slug}`} className="t-label sw-reveal-link" data-cursor="link">
                            SEE THE PROJECT
                          </Link>
                        </div>
                      </div>
                    )}
                    <canvas
                      ref={(el) => {
                        stills.current[i] = el;
                      }}
                      className="sw-canvas"
                      width={ROOM_W}
                      height={SCENE_H}
                      aria-hidden="true"
                    />
                  </div>
                  <p className="mt-3">
                    <span className="t-label text-signal-red tnum">{s.n} </span>
                    <span className="t-label text-paper">{s.title}</span>
                    <span className="sw-caption-line mt-1 block">{s.line}</span>
                  </p>
                </li>
              ))}
            </ol>
          ) : (
            <div className="keep-night sw-frame sw-stage">
              <canvas ref={canvas} className="sw-canvas" width={ROOM_W * 2} height={SCENE_H} aria-hidden="true" />
              {project && (
                <div ref={reveal} className="sw-reveal" data-state="off">
                  <Image
                    src={project.cover}
                    alt={`The ${project.client} home page`}
                    fill
                    sizes="(max-width: 1024px) 92vw, 70vw"
                    className="object-cover object-top"
                  />
                  <div className="sw-reveal-bar">
                    <span className="t-label bg-voltage-yellow px-2 py-1 text-void">{project.kind}</span>
                    <span className="t-label sw-reveal-host">{project.host}</span>
                    <Link href={`/work/${project.slug}`} className="t-label sw-reveal-link" data-cursor="link">
                      SEE THE PROJECT
                    </Link>
                  </div>
                </div>
              )}
              {!mounted && (
                <p className="t-body sw-fallback text-paper/70">
                  The studio walk is an animated pixel-art scene with fictional characters. It needs JavaScript.
                  Everything else on this page works without it.
                </p>
              )}
            </div>
          )}

          <div className="sw-foot">
            <p className="sw-note">
              Fictional characters in a scripted demo. Not real staff, visitors or client conversations.
              {!reduced && <span className="t-label sw-hint"> SCROLL TO WALK THROUGH THE STUDIO</span>}
            </p>
            <details className="sw-text">
              <summary className="t-label">Text version of the scene</summary>
              <ol>
                <li>Brief: the courier is handed a folder with a sample brief. Notes go up on the board: what the business does, who it is for, how people book.</li>
                <li>Words: the folder goes down on the writer&apos;s desk and a sample page is typed out: a headline, three services and a Book now button.</li>
                <li>Design: the words are laid out as a page, on a phone screen first.</li>
                <li>Build: the page is built and the enquiry form is tested on a phone.</li>
                <li>
                  Live: the finished site.
                  {projects[0] ? ` For example ${projects[0].client} (${projects[0].host}), a ${projects[0].kind.toLowerCase()}.` : ""}
                </li>
              </ol>
            </details>
          </div>
        </div>
      </section>
    </div>
    </div>
  );
}
