"use client";

import { useEffect, useRef, useState } from "react";
import { useContent } from "@/components/ContentProvider";
import { initGsap } from "@/lib/gsap";
import { useReducedMotion } from "@/lib/useReducedMotion";
import GlitchText from "@/components/GlitchText";
import RegistrationMarks from "@/components/RegistrationMarks";

const RED = "#FF1A1A";
const YELLOW = "#FFE800";
const PAPER = "#FAFAFA";
const VOID = "#0A0A0A";
const CARBON = "#161616";

/**
 * Effect 05 — SCROLL-SCRUBBED VIDEO.
 * A pinned full-viewport section where scroll position scrubs a canvas.
 * If a JPEG frame sequence exists in public/footage/scrub/ it plays that;
 * otherwise it draws the "1 SHOOT -> 8 VIDEOS" math procedurally, so the
 * section is never a grey box waiting on assets.
 */
export default function ScrubSection() {
  const content = useContent();
  const { oneShoot } = content.home;
  const reduced = useReducedMotion();

  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const progress = useRef(0);
  const frames = useRef<HTMLImageElement[]>([]);
  const hasFrames = useRef(false);
  const headBlock = useRef<HTMLDivElement>(null);
  const footBlock = useRef<HTMLDivElement>(null);
  const [step, setStep] = useState(0);

  // Try to preload the frame sequence. A single failure means we draw instead.
  useEffect(() => {
    let cancelled = false;
    const { count, pattern, enabled } = oneShoot.frames;
    // Only probe for a frame sequence when one has been switched on, so a
    // site without one doesn't 404 on every visit.
    if (!enabled) return;

    const first = new Image();
    first.src = pattern.replace("{n}", "0001");
    first.onload = () => {
      if (cancelled) return;
      hasFrames.current = true;
      frames.current = Array.from({ length: count }, (_, i) => {
        const img = new Image();
        img.src = pattern.replace("{n}", String(i + 1).padStart(4, "0"));
        return img;
      });
    };
    first.onerror = () => {
      hasFrames.current = false;
    };

    return () => {
      cancelled = true;
    };
  }, [oneShoot.frames]);

  // Draw loop.
  useEffect(() => {
    const cv = canvas.current;
    if (!cv) return;
    const ctx = cv.getContext("2d");
    if (!ctx) return;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = cv.getBoundingClientRect();
      cv.width = Math.round(rect.width * dpr);
      cv.height = Math.round(rect.height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw();
    };

    const pixelRect = (
      x: number,
      y: number,
      w: number,
      h: number,
      fill: string,
      stroke?: string
    ) => {
      ctx.fillStyle = fill;
      ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
      if (stroke) {
        ctx.strokeStyle = stroke;
        ctx.lineWidth = 3;
        ctx.strokeRect(Math.round(x) + 1.5, Math.round(y) + 1.5, Math.round(w) - 3, Math.round(h) - 3);
      }
    };

    const draw = () => {
      const rect = cv.getBoundingClientRect();
      const W = rect.width;
      const H = rect.height;
      const p = progress.current;

      ctx.fillStyle = VOID;
      ctx.fillRect(0, 0, W, H);

      // Real footage path.
      if (hasFrames.current && frames.current.length) {
        const idx = Math.min(
          frames.current.length - 1,
          Math.floor(p * (frames.current.length - 1))
        );
        const img = frames.current[idx];
        if (img?.complete && img.naturalWidth) {
          const scale = Math.max(W / img.naturalWidth, H / img.naturalHeight);
          const dw = img.naturalWidth * scale;
          const dh = img.naturalHeight * scale;
          ctx.drawImage(img, (W - dw) / 2, (H - dh) / 2, dw, dh);
          return;
        }
      }

      // Procedural fallback: the math, drawn.
      // The overlay copy owns a band at the top and one at the bottom, so
      // the drawing is centred in what is left rather than in the section.
      const mobile = W < 760;
      // Measure the overlay copy rather than guessing: the drawing must
      // never collide with the headline above or the step caption below.
      const padTop =
        (headBlock.current?.getBoundingClientRect().height ?? 160) +
        (mobile ? 104 : 142);
      const padBottom =
        (footBlock.current?.getBoundingClientRect().height ?? 120) + 52;
      const usableH = Math.max(120, H - padTop - padBottom);
      const cy = padTop + usableH / 2;

      const cols = mobile ? 2 : 4;
      const rows = 8 / cols;
      const gap = mobile ? 8 : 16;

      // Cards are sized to fit the usable band, never the whole viewport.
      const cardH = Math.min(
        (usableH - (rows - 1) * gap) / rows,
        mobile ? W * 0.3 * (16 / 9) : 190
      );
      const cardW = cardH * (9 / 16);

      const gridW = cols * cardW + (cols - 1) * gap;
      const gridH = rows * cardH + (rows - 1) * gap;
      const gridX = W - gridW - (mobile ? 12 : 56);
      const gy = cy - gridH / 2;

      // The single source clip on the left, shrinking as outputs appear.
      const srcShrink = 1 - Math.min(p * 1.4, 1) * 0.3;
      const srcH = Math.min(usableH * 0.82, gridH) * srcShrink;
      const srcW = srcH * (9 / 16);
      const srcX = mobile ? 12 : 56;
      const srcY = cy - srcH / 2;

      pixelRect(srcX, srcY, srcW, srcH, CARBON, PAPER);

      // Sweeping "record head" inside the source clip.
      const headY = srcY + ((p * 2.2) % 1) * srcH;
      pixelRect(srcX + 3, headY, srcW - 6, 4, RED);

      ctx.fillStyle = PAPER;
      ctx.font = `700 ${mobile ? 10 : 13}px ui-monospace, monospace`;
      ctx.fillText("1 SHOOT", srcX, srcY - 14);
      ctx.fillStyle = YELLOW;
      ctx.fillText(`${Math.round(p * 165)} MIN ON SITE`, srcX, srcY + srcH + 24);

      const revealed = p * 8;

      for (let i = 0; i < 8; i += 1) {
        const col = i % cols;
        const row = Math.floor(i / cols);
        const x = gridX + col * (cardW + gap);
        const y = gy + row * (cardH + gap);

        const local = Math.max(0, Math.min(1, revealed - i));
        if (local <= 0) {
          // Ghost slot so the layout never jumps.
          ctx.strokeStyle = "rgba(250,250,250,0.10)";
          ctx.lineWidth = 2;
          ctx.strokeRect(Math.round(x), Math.round(y), Math.round(cardW), Math.round(cardH));
          continue;
        }

        // Connector back to the source, drawn under the card.
        ctx.strokeStyle = `rgba(255,232,0,${0.18 * local})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(srcX + srcW, cy);
        ctx.lineTo(x, y + cardH / 2);
        ctx.stroke();

        // Pixel-block wipe in, bottom to top.
        const visibleH = cardH * local;
        pixelRect(x, y + (cardH - visibleH), cardW, visibleH, CARBON, PAPER);

        if (local > 0.7) {
          ctx.fillStyle = YELLOW;
          ctx.font = `700 ${mobile ? 9 : 11}px ui-monospace, monospace`;
          ctx.fillText(`0${i + 1}`, x + 6, y + cardH - 10);
        }
      }

      ctx.fillStyle = PAPER;
      ctx.font = `700 ${mobile ? 10 : 13}px ui-monospace, monospace`;
      ctx.fillText(`${Math.floor(revealed)} VIDEOS`, gridX, gy - 14);

      // Progress rule along the bottom.
      pixelRect(0, H - 6, W, 6, "rgba(250,250,250,0.12)");
      pixelRect(0, H - 6, W * p, 6, YELLOW);
    };

    // Scroll wiring.
    let cleanup = () => {};

    if (reduced) {
      progress.current = 1;
      setStep(oneShoot.steps.length - 1);
      draw();
    } else {
      const { gsap, ScrollTrigger } = initGsap();

      // A gsap.context scoped to this section, reverted on unmount.
      // This matters more than it looks: `pin: true` wraps the section in a
      // pin-spacer div, so the element React thinks it owns gains a new
      // parent. Tearing down with a bare kill() leaves that wrapper in place
      // and React's unmount then throws "node to be removed is not a child
      // of this node", blanking the next page. revert() unwraps it first.
      const ctx = gsap.context(() => {
        ScrollTrigger.create({
          trigger: wrap.current,
          start: "top top",
          end: "+=320%",
          pin: true,
          pinSpacing: true,
          scrub: 0.6,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            progress.current = self.progress;
            setStep(
              Math.min(
                oneShoot.steps.length - 1,
                Math.floor(self.progress * oneShoot.steps.length)
              )
            );
            draw();
          },
        });
      }, wrap);

      cleanup = () => ctx.revert();
    }

    resize();
    window.addEventListener("resize", resize);

    return () => {
      window.removeEventListener("resize", resize);
      cleanup();
    };
  }, [reduced, oneShoot.steps.length]);

  const active = oneShoot.steps[step];

  return (
    // The outer div is load-bearing, not decorative. ScrollTrigger's pin
    // wraps <section> in its own pin-spacer, changing that node's parent.
    // React removes the topmost host node of a deleted subtree BEFORE it
    // runs effect cleanups, so if <section> were the direct child here the
    // unmount would throw and blank the next page. With this wrapper React
    // only ever removes the div, whose parent never changes.
    <div>
      <section
        ref={wrap}
        className="relative h-[100svh] w-full overflow-hidden border-y-[6px] border-paper bg-void"
        data-section="06"
        data-section-label="CONTENT & VIDEO"
        aria-labelledby="scrub-title"
      >
      <canvas ref={canvas} className="absolute inset-0 h-full w-full" aria-hidden="true" />
      <RegistrationMarks colour="var(--color-paper)" />

      <div className="pointer-events-none relative z-20 flex h-full flex-col justify-between p-5 pt-24 md:p-10 md:pt-32">
        <div ref={headBlock}>
          <p className="t-label mb-3 text-signal-red">{oneShoot.eyebrow}</p>
          <h2
            id="scrub-title"
            className="t-display text-paper"
            style={{ fontSize: "var(--size-d2)" }}
          >
            <GlitchText text={oneShoot.title} />
          </h2>
          <p className="t-body mt-3 max-w-md text-paper/70">{oneShoot.sub}</p>
        </div>

        <div
          ref={footBlock}
          className="flex items-end justify-between gap-6 border-t-[3px] border-paper/20 pt-5"
        >
          <div className="max-w-md">
            <span className="t-label tnum text-voltage-yellow">{active.t}</span>
            <h3 className="t-sub mt-2 text-2xl text-paper md:text-4xl">{active.label}</h3>
            <p className="t-body mt-2 text-paper/55">{active.line}</p>
          </div>
          <span className="t-label hidden shrink-0 text-paper/35 md:block">
            {String(step + 1).padStart(2, "0")} / {String(oneShoot.steps.length).padStart(2, "0")}
          </span>
        </div>
      </div>

        {/* Screen-reader equivalent of the scrubbed animation. */}
        <ol className="sr-only">
          {oneShoot.steps.map((s) => (
            <li key={s.t}>
              {s.t} — {s.label}: {s.line}
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
