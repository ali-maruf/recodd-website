"use client";

import { useState } from "react";
import TerminalForm, { type FieldProgress } from "@/components/contact/TerminalForm";

// Each part of the station, the field that powers it, and its label.
const PARTS: { key: string; label: string }[] = [
  { key: "name", label: "CREW ID" },
  { key: "business", label: "CALLSIGN" },
  { key: "email", label: "UPLINK" },
  { key: "phone", label: "BACKUP LINE" },
  { key: "web", label: "BEACON" },
  { key: "suburb", label: "COORDINATES" },
  { key: "state", label: "SECTOR" },
  { key: "industry", label: "PAYLOAD" },
  { key: "need", label: "MISSION" },
  { key: "budget", label: "FUEL" },
  { key: "promote", label: "MESSAGE" },
];

/**
 * MISSION CONTROL AT 2AM — /contact.
 *
 * The enquiry form is the transmission desk of a cluttered space station.
 * Each field that is filled in properly switches on one part of the scene
 * above it (the dish, the beacon, the lamps on the console) and the signal
 * meter climbs. The scene is decoration and is hidden from assistive tech;
 * the form underneath is the ordinary form, with its labels, its server
 * validation and its messages unchanged. Out the window: the dark side of
 * the planet at night, the bright side by day.
 */
export default function MissionControl() {
  const [p, setP] = useState<FieldProgress>({});
  const lit = (k: string) => Boolean(p[k]);
  const count = PARTS.filter((x) => lit(x.key)).length;
  const signal = Math.round((count / PARTS.length) * 100);

  return (
    <div className="mc">
      <div className="mc-scene" aria-hidden="true">
        <div className="mc-window">
          <span className="mc-stars" />
          <span className="mc-planet" />
          <span className={`mc-sat ${lit("web") ? "on" : ""}`} />
        </div>
        <span className={`mc-dish ${lit("email") ? "on" : ""}`}>
          <i />
        </span>
        <div className="mc-console">
          <div className="mc-screens">
            <span className={`mc-screen ${lit("name") ? "on" : ""}`}>
              <i />
              <i />
            </span>
            <span className={`mc-screen big ${lit("promote") ? "on" : ""}`}>
              <i />
              <i />
              <i />
            </span>
            <span className={`mc-screen ${lit("business") ? "on" : ""}`}>
              <i />
            </span>
          </div>
          <div className="mc-lamps">
            {PARTS.map((x) => (
              <span key={x.key} className={`mc-lamp ${lit(x.key) ? "on" : ""}`}>
                <i />
                <b>{x.label}</b>
              </span>
            ))}
          </div>
        </div>
        <span className="mc-mug" />
        <span className="mc-notes">
          <i />
          <i />
        </span>
        <span className="mc-cable" />
        <div className="mc-meter">
          <span className="t-label">SIGNAL</span>
          <span className="mc-bar">
            <span style={{ width: `${signal}%` }} />
          </span>
          <span className="t-label tnum">{signal}%</span>
        </div>
      </div>

      <div className="mc-desk keep-night">
        <TerminalForm onProgress={setP} />
      </div>
    </div>
  );
}
