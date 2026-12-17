"use client";

import { useEffect, useState } from "react";
import { currentMode, onModeChange, setMode, type Mode } from "@/lib/mode";
import { onSoundChange, play, setSound, soundOn } from "@/lib/sfx";

/** 16 x 16 pixel icons, drawn as rects so they stay crisp at any size. */
function Px({ cells, className = "" }: { cells: string[]; className?: string }) {
  return (
    <svg viewBox="0 0 16 16" width="16" height="16" shapeRendering="crispEdges" aria-hidden="true" className={className}>
      {cells.flatMap((row, y) =>
        [...row].map((c, x) => (c === "#" ? <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" fill="currentColor" /> : null))
      )}
    </svg>
  );
}

const SUN = [
  "       ##       ",
  "  #    ##    #  ",
  "   #        #   ",
  "      ####      ",
  "    ########    ",
  "    ########    ",
  "## ########## ##",
  "## ########## ##",
  "   ##########   ",
  "    ########    ",
  "    ########    ",
  "      ####      ",
  "   #        #   ",
  "  #    ##    #  ",
  "       ##       ",
  "                ",
];
const MOON = [
  "                ",
  "      ####      ",
  "    ####    #   ",
  "   ####         ",
  "  ####       #  ",
  "  ####          ",
  " #####          ",
  " #####          ",
  " ######         ",
  " #######      # ",
  "  ########   #  ",
  "  ############  ",
  "   ##########   ",
  "     ######     ",
  "                ",
  "                ",
];
const SPEAKER = [
  "                ",
  "      #         ",
  "     ##         ",
  "    ###         ",
  " ######         ",
  " ######         ",
  " ######         ",
  " ######         ",
  " ######         ",
  " ######         ",
  "    ###         ",
  "     ##         ",
  "      #         ",
  "                ",
  "                ",
  "                ",
];
const WAVES = [
  "                ",
  "           #    ",
  "        #   #   ",
  "         #   #  ",
  "         #   #  ",
  "          #  #  ",
  "          #  #  ",
  "          #  #  ",
  "          #  #  ",
  "         #   #  ",
  "         #   #  ",
  "        #   #   ",
  "           #    ",
  "                ",
  "                ",
  "                ",
];
const CROSS = [
  "                ",
  "                ",
  "                ",
  "                ",
  "        #   #   ",
  "         # #    ",
  "          #     ",
  "         # #    ",
  "        #   #   ",
  "                ",
  "                ",
  "                ",
  "                ",
  "                ",
  "                ",
  "                ",
];

/**
 * The sun/moon switch and the sound switch, side by side. Both are small
 * fixed-size squares so adding them never moves the navigation. "studio"
 * matches the black top bar; "garden" matches the /book header.
 */
export default function AmbientControls({ skin = "studio", className = "" }: { skin?: "studio" | "garden"; className?: string }) {
  const [mode, setLocalMode] = useState<Mode | null>(null);
  const [sound, setLocalSound] = useState(false);

  useEffect(() => {
    setLocalMode(currentMode());
    setLocalSound(soundOn());
    const a = onModeChange(setLocalMode);
    const b = onSoundChange(setLocalSound);
    return () => {
      a();
      b();
    };
  }, []);

  const box =
    skin === "garden"
      ? "ambient-btn ambient-garden"
      : "ambient-btn ambient-studio";

  return (
    <div className={`flex shrink-0 items-center gap-1.5 ${className}`}>
      <button
        type="button"
        className={box}
        data-sfx="toggle"
        aria-pressed={mode === null ? undefined : mode === "night"}
        aria-label="Night mode"
        title={mode === "night" ? "Switch to day" : "Switch to night"}
        onClick={() => setMode(currentMode() === "night" ? "day" : "night")}
      >
        {/* Which icon shows is decided by CSS from <html data-mode>, so it is
            right from the first paint. */}
        <Px cells={SUN} className="mode-icon-day" />
        <Px cells={MOON} className="mode-icon-night" />
      </button>
      <button
        type="button"
        className={`${box} ambient-wide`}
        aria-pressed={sound}
        aria-label="Sound effects"
        title={sound ? "Sound is on. Switch it off" : "Sound is off. Switch it on"}
        onClick={() => {
          const next = !sound;
          setSound(next);
          // Turning sound on is the first gesture that may make one.
          if (next) play("toggle");
        }}
      >
        <span className="relative block h-4 w-4">
          <Px cells={SPEAKER} className="absolute inset-0" />
          <Px cells={sound ? WAVES : CROSS} className="absolute inset-0" />
        </span>
        <span className="ambient-text">{sound ? "ON" : "OFF"}</span>
      </button>
    </div>
  );
}
