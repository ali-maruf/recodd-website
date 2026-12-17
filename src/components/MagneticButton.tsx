"use client";

import Link from "next/link";
import { ReactNode, useCallback, useRef, useState } from "react";
import { useIsDesktop, useReducedMotion } from "@/lib/useReducedMotion";

type Variant = "red" | "yellow" | "outline" | "black";

const SKIN: Record<Variant, { base: string; invert: string }> = {
  red: {
    base: "cta-solid",
    invert: "bg-voltage-yellow text-void border-void",
  },
  yellow: {
    base: "bg-voltage-yellow text-void border-void",
    invert: "bg-void text-voltage-yellow border-voltage-yellow",
  },
  outline: {
    base: "bg-transparent text-paper border-paper",
    invert: "bg-voltage-yellow text-void border-voltage-yellow",
  },
  black: {
    base: "bg-void text-paper border-void",
    invert: "bg-voltage-yellow text-void border-void",
  },
};

/**
 * Effect 08 — MAGNETIC BUTTON.
 * Pulls toward the cursor inside ~40px, inverts on hover, and sweeps a thin
 * scanline across itself on press, where it also sinks into its hard shadow.
 * The red variant is the solid primary: deep red at night, near-black by
 * day (see .cta-solid in globals.css). Renders as <a> or <button>.
 */
export default function MagneticButton({
  children,
  href,
  onClick,
  type = "button",
  variant = "red",
  className = "",
  strength = 40,
  disabled = false,
}: {
  children: ReactNode;
  href?: string;
  onClick?: () => void;
  type?: "button" | "submit";
  variant?: Variant;
  className?: string;
  strength?: number;
  disabled?: boolean;
}) {
  const ref = useRef<HTMLElement>(null);
  const [hover, setHover] = useState(false);
  const [sweep, setSweep] = useState(false);
  const isDesktop = useIsDesktop();
  const reduced = useReducedMotion();
  const magnetic = isDesktop && !reduced;

  const onMove = useCallback(
    (e: React.PointerEvent) => {
      if (!magnetic) return;
      const el = ref.current;
      if (!el) return;
      const box = el.getBoundingClientRect();
      const dx = e.clientX - (box.left + box.width / 2);
      const dy = e.clientY - (box.top + box.height / 2);
      // Cap the pull so it never detaches from its layout slot.
      const pull = Math.min(strength, Math.hypot(dx, dy)) / Math.max(strength, 1);
      el.style.transform = `translate3d(${dx * 0.32 * pull}px, ${dy * 0.32 * pull}px, 0)`;
    },
    [magnetic, strength]
  );

  const onLeave = useCallback(() => {
    setHover(false);
    const el = ref.current;
    if (el) el.style.transform = "translate3d(0,0,0)";
  }, []);

  const press = useCallback(() => {
    if (reduced) return;
    setSweep(true);
    window.setTimeout(() => setSweep(false), 420);
  }, [reduced]);

  const skin = SKIN[variant];
  const classes = [
    "magnetic-btn relative inline-flex items-center justify-center overflow-hidden",
    `border-[3px] px-7 py-4 t-label btn-v-${variant}`,
    "transition-colors duration-150",
    hover ? skin.invert : skin.base,
    disabled ? "is-disabled pointer-events-none" : "",
    className,
  ].join(" ");

  const inner = (
    <>
      <span className="relative z-10 flex items-center gap-3">
        <span aria-hidden="true">[</span>
        {children}
        <span aria-hidden="true">]</span>
      </span>
      {sweep && <span className="btn-sweep" aria-hidden="true" />}
    </>
  );

  const shared = {
    className: classes,
    onPointerMove: onMove,
    onPointerEnter: () => setHover(true),
    onPointerLeave: onLeave,
    onPointerDown: press,
    "data-cursor": "link" as const,
  };

  if (href) {
    return (
      <Link
        {...shared}
        ref={ref as React.Ref<HTMLAnchorElement>}
        href={href}
        onClick={onClick}
      >
        {inner}
      </Link>
    );
  }

  return (
    <button
      {...shared}
      ref={ref as React.Ref<HTMLButtonElement>}
      type={type}
      onClick={onClick}
      disabled={disabled}
    >
      {inner}
    </button>
  );
}
