"use client";

import { useEffect } from "react";

/**
 * Last-resort screen if the root layout itself fails. It renders its own
 * <html>, so it cannot rely on the site's fonts or stylesheet.
 */
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[REC ODD] Fatal error:", error);
  }, [error]);

  return (
    <html lang="en-AU">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: 20,
          background: "#0A0A0A",
          color: "#FAFAFA",
          fontFamily: "ui-monospace, monospace",
          textAlign: "center",
          padding: 24,
        }}
      >
        <span style={{ width: 14, height: 14, background: "#FF1A1A" }} />
        <h1 style={{ fontSize: 28, letterSpacing: "0.15em", margin: 0 }}>SIGNAL LOST</h1>
        <p style={{ color: "rgba(250,250,250,0.55)", maxWidth: 420, lineHeight: 1.5 }}>
          The site failed to load. Reload the page. If it keeps happening, please try again a little later.
        </p>
        <button
          type="button"
          onClick={reset}
          style={{
            background: "#FFE800",
            color: "#0A0A0A",
            border: "3px solid #FFE800",
            padding: "12px 24px",
            letterSpacing: "0.15em",
            textTransform: "uppercase",
            cursor: "pointer",
          }}
        >
          Reload
        </button>
        {error.digest && <span style={{ color: "rgba(250,250,250,0.25)", fontSize: 12 }}>REF {error.digest}</span>}
      </body>
    </html>
  );
}
