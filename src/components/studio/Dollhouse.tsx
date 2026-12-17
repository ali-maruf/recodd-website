"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import type { TeamMember } from "@/lib/content-types";

// The animated cast from the home page, loaded only when its floor is near.
const PixelStudio = dynamic(() => import("@/components/pixel-studio/PixelStudio"), { ssr: false, loading: () => null });

type Kind = "web" | "sales" | "video" | "desk";
const kindOf = (role: string): Kind => (/web|dev|site/i.test(role) ? "web" : /sale|oper|account/i.test(role) ? "sales" : /video|film|edit|content/i.test(role) ? "video" : "desk");

/** The furniture that says what happens in a room, drawn in blocks. */
function Props({ kind }: { kind: Kind }) {
  if (kind === "web")
    return (
      <span className="dh-props">
        <span className="dh-monitor">
          <i style={{ width: "70%" }} />
          <i style={{ width: "45%", background: "#ff1a1a" }} />
          <i style={{ width: "60%" }} />
          <i style={{ width: "35%", background: "#ffe800" }} />
        </span>
        <span className="dh-desk" />
      </span>
    );
  if (kind === "sales")
    return (
      <span className="dh-props">
        <span className="dh-board">
          {Array.from({ length: 8 }, (_, i) => (
            <i key={i} className={i === 2 || i === 5 ? "on" : ""} />
          ))}
        </span>
        <span className="dh-phone" />
        <span className="dh-desk" />
      </span>
    );
  if (kind === "video")
    return (
      <span className="dh-props">
        <span className="dh-camera" />
        <span className="dh-tripod" />
        <span className="dh-monitor wide">
          <i style={{ width: "30%", background: "#ff1a1a" }} />
          <i style={{ width: "55%", background: "#ffe800" }} />
          <i style={{ width: "40%" }} />
        </span>
        <span className="dh-desk" />
      </span>
    );
  return (
    <span className="dh-props">
      <span className="dh-desk" />
    </span>
  );
}

/**
 * THE AFTER-HOURS DOLLHOUSE — /studio.
 *
 * The studio as a cutaway building. The upper floors are the real team:
 * one room each, with their name and role on the door, taken from Admin →
 * Site copy → Studio → Team. Choosing a room switches its light on and
 * shows what that person does. The ground floor is the night shift: the
 * animated cast from the home page, labelled plainly as fictional
 * characters, so no one mistakes them for staff.
 */
export default function Dollhouse({ team }: { team: TeamMember[] }) {
  const [on, setOn] = useState(0);
  const [castNear, setCastNear] = useState(false);
  const castRef = useRef<HTMLDivElement>(null);
  const person = team[on] ?? team[0];

  useEffect(() => {
    const el = castRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setCastNear(true), { rootMargin: "300px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div className="grid gap-10 lg:grid-cols-12">
      <div className="lg:col-span-8">
        <div className="dh-building">
          <div className="dh-roof" aria-hidden="true">
            <span className="dh-sign">
              <b>REC</b> ODD <i className="rec-dot" />
            </span>
            <span className="dh-antenna" />
          </div>

          <p className="t-label dh-floor-label">
            <span className="dh-real">REAL TEAM</span> UPSTAIRS · CHOOSE A ROOM
          </p>
          <ul className="dh-floor" aria-label="The team">
            {team.map((m, i) => {
              const kind = kindOf(m.role);
              const lit = on === i;
              return (
                <li key={m.name + i} className="dh-cell">
                  <button
                    type="button"
                    data-sfx="select"
                    aria-pressed={lit}
                    aria-controls="dh-card"
                    onClick={() => setOn(i)}
                    className={`dh-room ${lit ? "is-lit" : ""}`}
                  >
                    <span className="dh-window" aria-hidden="true">
                      <span className="dh-sky" />
                    </span>
                    <span className="dh-lamp" aria-hidden="true" />
                    <Props kind={kind} />
                    <span className="dh-figure" aria-hidden="true">
                      <i />
                    </span>
                    <span className="dh-door">
                      <span className="t-label dh-name">{m.name}</span>
                      <span className="t-label dh-role">{m.role}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>

          <p className="t-label dh-floor-label">
            <span className="dh-fake">FICTIONAL CHARACTERS</span> GROUND FLOOR · THE NIGHT SHIFT
          </p>
          <div ref={castRef} className="dh-ground">
            <p className="t-body mb-4 text-sm text-paper/70">
              Byte, Hue, Reel and Dot are made-up pixel characters who keep the studio busy after hours. They are not
              staff. The real people are upstairs.
            </p>
            {castNear ? <PixelStudio /> : <div className="dh-cast-wait" aria-hidden="true" />}
          </div>
          <div className="dh-street" aria-hidden="true" />
        </div>
      </div>

      {/* Whoever's room is lit. */}
      <aside className="lg:col-span-4">
        <div id="dh-card" className="dh-card lg:sticky lg:top-32" aria-live="polite">
          <p className="t-label flex items-center gap-2">
            <span className="dh-real">REAL TEAM</span>
            ROOM {String(on + 1).padStart(2, "0")} / {String(team.length).padStart(2, "0")}
          </p>
          {person?.photo?.trim() ? (
            <div className="relative mt-5 aspect-[4/5] w-full max-w-[14rem] border-[3px] border-paper">
              <Image src={person.photo} alt={`${person.name}, ${person.role} at REC ODD STUDIOS`} fill sizes="14rem" className="object-cover" />
            </div>
          ) : null}
          <h3 className="t-display t-d3 mt-5 text-paper">{person?.name}</h3>
          <p className="t-label mt-3 text-voltage-yellow">{person?.role}</p>
          <p className="t-body mt-4 text-lg text-paper/75">{person?.line}</p>
        </div>
      </aside>
    </div>
  );
}
