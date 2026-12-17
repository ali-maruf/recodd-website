"use client";

import { ElementType, useEffect, useState } from "react";
import { useReducedMotion } from "@/lib/useReducedMotion";

/**
 * Effect 04 — GLITCH TEXT.
 * Headline RGB-tears on hover. It never hides or scrambles the text on
 * arrival: a page title has to be readable the moment it paints.
 */
export default function GlitchText({
  text,
  as = "span",
  className = "",
  hoverTear = true,
  style,
}: {
  text: string;
  as?: ElementType;
  className?: string;
  /** Kept so existing callers compile; the entry animation is gone. */
  delay?: number;
  speed?: number;
  hoverTear?: boolean;
  style?: React.CSSProperties;
}) {
  // A polymorphic ElementType widens JSX children to `never`, so pin the
  // prop shape to a plain span. Any tag still renders correctly at runtime.
  const Tag = as as "span";

  const reduced = useReducedMotion();
  const [display, setDisplay] = useState(text);
  const [torn, setTorn] = useState(false);

  // The heading is readable from the first frame: no scramble on arrival.
  // Only the hover tear remains.
  useEffect(() => setDisplay(text), [text]);

  return (
    <Tag
      className={`glitch-text ${torn ? "is-torn" : ""} ${className}`}
      data-text={display}
      style={style}
      onMouseEnter={
        hoverTear && !reduced
          ? () => {
              setTorn(true);
              window.setTimeout(() => setTorn(false), 260);
            }
          : undefined
      }
    >
      {/* The finished text reserves the space (invisible but in flow), so
          scrambled glyphs of different widths can never re-wrap the heading
          and push the page around. The scramble paints on top of it. */}
      <span className="glitch-sizer" aria-hidden="true">{text}</span>
      <span className="sr-only">{text}</span>
      <span className="glitch-layer" aria-hidden="true">
        {display}
      </span>
    </Tag>
  );
}
