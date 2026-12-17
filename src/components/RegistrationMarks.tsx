/**
 * Corner crosshair / registration marks — the viewfinder frame.
 * Drawn as pixel diamonds, no curves.
 */
export default function RegistrationMarks({
  colour = "var(--ink-yellow)",
  inset = "1.25rem",
  size = 22,
}: {
  colour?: string;
  inset?: string;
  size?: number;
}) {
  const corners = [
    { top: inset, left: inset, rotate: "0deg" },
    { top: inset, right: inset, rotate: "90deg" },
    { bottom: inset, right: inset, rotate: "180deg" },
    { bottom: inset, left: inset, rotate: "270deg" },
  ];

  return (
    <div className="pointer-events-none absolute inset-0 z-20" aria-hidden="true">
      {corners.map((c, i) => (
        <span
          key={i}
          className="absolute"
          style={{ ...c, width: size, height: size, transform: `rotate(${c.rotate})` }}
        >
          {/* horizontal arm */}
          <span
            className="absolute left-0 top-0 block"
            style={{ width: size, height: 3, background: colour }}
          />
          {/* vertical arm */}
          <span
            className="absolute left-0 top-0 block"
            style={{ width: 3, height: size, background: colour }}
          />
          {/* pixel diamond */}
          <span
            className="absolute block"
            style={{
              left: size * 0.36,
              top: size * 0.36,
              width: 5,
              height: 5,
              background: colour,
            }}
          />
        </span>
      ))}
    </div>
  );
}
